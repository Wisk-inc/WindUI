"""Prompt building and streaming from an OpenAI-compatible inference server.

The default path renders the conversation with the Llama-3 chat template itself
and calls ``/v1/completions``. Owning the template gives exact control over
prefills (thinking, "continue this message", group-chat speaker names) and works
the same on vLLM and llama.cpp. ``template="server"`` instead sends structured
messages to ``/v1/chat/completions`` and lets the server apply the template.
"""

from __future__ import annotations

import json
import math
import re
import time
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any
from collections.abc import AsyncIterator

import httpx

# --------------------------------------------------------------------------- styles
# Chat styles: user-facing presets that change sampling and response length.
STYLES: dict[str, dict[str, Any]] = {
    "balanced": {
        "label": "Balanced",
        "description": "The default. Natural, in-character replies of a paragraph or two.",
        "params": {},
        "hint": "Keep replies to one to three paragraphs unless the scene calls for more.",
    },
    "expressive": {
        "label": "Expressive",
        "description": "More creative and surprising. Vivid actions, emotions and plot twists.",
        "params": {"temperature": 1.15, "min_p": 0.04},
        "hint": "Be vivid and expressive: rich sensory detail, strong emotions, bold creative choices.",
    },
    "precise": {
        "label": "Precise",
        "description": "Focused and consistent. Sticks closely to the character and the facts.",
        "params": {"temperature": 0.7, "min_p": 0.1},
        "hint": "Be focused and consistent. Stay close to the established facts and the character's voice.",
    },
    "storyteller": {
        "label": "Storyteller",
        "description": "Long, novel-like replies with detailed narration.",
        "params": {"max_tokens": 900},
        "hint": "Write long, immersive, novel-style replies (three to six paragraphs) with detailed narration.",
    },
    "snappy": {
        "label": "Snappy",
        "description": "Short, fast, text-message style replies.",
        "params": {"max_tokens": 160},
        "hint": "Reply briefly, like a text message: one to three sentences.",
    },
}

DEFAULT_GEN = {
    "temperature": 1.0,
    "min_p": 0.05,
    "top_p": 1.0,
    "top_k": 0,
    "repetition_penalty": 1.0,
    "frequency_penalty": 0.0,
    "presence_penalty": 0.0,
    "max_tokens": 500,
    "context_size": 32768,
    "reasoning": "off",          # "off" | "on": prefill <think> so the model reasons first
    "reasoning_budget": 1200,    # extra tokens allowed when reasoning is on
    "show_reasoning": True,
    "seed": None,
    "template": "llama3",        # "llama3" | "chatml" | "server"
    "system_prompt": "",         # custom system prompt template; empty = built-in
    "stop": [],
}

DEFAULT_SYSTEM = """You are {{char}}. You are in an ongoing, immersive roleplay chat with {{user}}. Stay fully in character at all times and never mention being an AI or a language model unless {{char}} is one."""

GUIDELINES = """- Write only {{char}}'s own words, actions and thoughts. Never write dialogue, actions, thoughts or decisions for {{user}}.
- Put actions and descriptions in *asterisks* and write dialogue as plain text.
- React to what {{user}} just said and did, show {{char}}'s personality and emotions, and keep the story moving.
- Do not repeat earlier replies or phrases; vary wording and sentence structure."""

LLAMA3_SPECIALS = re.compile(r"<\|(?:begin_of_text|end_of_text|start_header_id|end_header_id|eot_id|eom_id|python_tag|finetune_right_pad_id|reserved_special_token_\d+)\|>")
CHATML_SPECIALS = re.compile(r"<\|im_(?:start|end)\|>")


def sub_macros(text: str, char: str, user: str) -> str:
    if not text:
        return ""
    text = re.sub(r"\{\{\s*char\s*\}\}|<BOT>", char, text, flags=re.I)
    text = re.sub(r"\{\{\s*user\s*\}\}|<USER>", user, text, flags=re.I)
    return text


def clean_text(text: str) -> str:
    return CHATML_SPECIALS.sub("", LLAMA3_SPECIALS.sub("", text or ""))


# ----------------------------------------------------------------------- tokens
class TokenCounter:
    """Counts tokens with the model's tokenizer.json when available, else estimates."""

    def __init__(self, tokenizer_path: str | None = None):
        self.tok = None
        self.path = tokenizer_path
        self._next_try = 0.0
        self._count = lru_cache(maxsize=8192)(self._count_uncached)
        self._load()

    def _load(self) -> None:
        """Load tokenizer.json; if it is not there yet (still downloading), try again later."""
        if self.tok is not None or not self.path or time.monotonic() < self._next_try:
            return
        self._next_try = time.monotonic() + 15
        try:
            from tokenizers import Tokenizer  # type: ignore

            self.tok = Tokenizer.from_file(self.path)
            self._count.cache_clear()       # drop the estimates made so far
        except Exception:  # noqa: BLE001 - optional dependency or missing file: estimate instead
            self.tok = None

    @property
    def exact(self) -> bool:
        self._load()
        return self.tok is not None

    def _count_uncached(self, text: str) -> int:
        if self.tok is not None:
            return len(self.tok.encode(text, add_special_tokens=False).ids)
        # ~3.6 characters per token for English prose with Llama-3's tokenizer; err high.
        return math.ceil(len(text) / 3.3)

    def count(self, text: str) -> int:
        self._load()
        return self._count(text or "")


# ------------------------------------------------------------------------ prompt
@dataclass
class PromptMessage:
    role: str            # "system" | "user" | "assistant"
    content: str
    turn_id: str | None = None
    pinned: bool = False


@dataclass
class BuiltPrompt:
    system: str
    messages: list[PromptMessage]
    prefill: str
    prompt_tokens: int
    dropped: int
    text: str = ""
    stop: list[str] = field(default_factory=list)


def _section(title: str, body: str) -> str:
    body = (body or "").strip()
    return f"[{title}]\n{body}" if body else ""


def character_block(ch: dict, char_name: str, user_name: str) -> str:
    parts = []
    if ch.get("tagline"):
        parts.append(f"Tagline: {ch['tagline'].strip()}")
    desc = (ch.get("description") or "").strip()
    definition = (ch.get("definition") or "").strip()
    if desc and desc not in definition:
        parts.append(desc)
    if definition:
        parts.append(definition.replace("END_OF_DIALOG", "").strip())
    return sub_macros("\n\n".join(parts), char_name, user_name)


def build_system_prompt(*, speaker: dict, members: list[dict], persona: dict | None, user_name: str,
                        chat: dict, gen: dict, style: dict, pinned_overflow: list[str],
                        mode: str) -> str:
    char_name = speaker["name"]
    template = (gen.get("system_prompt") or "").strip() or DEFAULT_SYSTEM
    if len(members) > 1:
        others = ", ".join(m["name"] for m in members if m["id"] != speaker["id"])
        template += (f"\nThis is a group chat between {{{{user}}}} and these characters: "
                     f"{', '.join(m['name'] for m in members)}. Other characters ({others}) speak for themselves.")
    sections = [sub_macros(template, char_name, user_name)]
    if speaker.get("system_prompt"):
        sections.append(sub_macros(speaker["system_prompt"], char_name, user_name))

    for m in members:
        sections.append(_section(f"Character: {m['name']}", character_block(m, m["name"], user_name)))

    persona_text = ""
    if persona:
        persona_text = sub_macros(persona.get("description", ""), char_name, user_name)
    sections.append(_section(f"User: {user_name}", persona_text or f"{user_name} is chatting with {char_name}."))

    if chat.get("scenario"):
        sections.append(_section("Scenario", sub_macros(chat["scenario"], char_name, user_name)))
    if chat.get("memory"):
        sections.append(_section(f"{char_name}'s memories (always true, never forget)",
                                 sub_macros(chat["memory"], char_name, user_name)))
    if pinned_overflow:
        sections.append(_section("Pinned messages from earlier in the chat", "\n".join(pinned_overflow)))

    guide = GUIDELINES
    hint = style.get("hint")
    if hint:
        guide += "\n- " + hint
    if mode == "impersonate":
        guide = (f"- Write {user_name}'s next message in first person, matching how {user_name} has been writing.\n"
                 f"- Write only {user_name}'s words and actions, not {char_name}'s.")
    sections.append(_section("Guidelines", sub_macros(guide, char_name, user_name)))
    return "\n\n".join(s for s in sections if s).strip()


def render_template(template: str, system: str, messages: list[PromptMessage], prefill: str,
                    open_role: str = "assistant") -> str:
    if template == "chatml":
        out = [f"<|im_start|>system\n{system}<|im_end|>\n"] if system else []
        for m in messages:
            out.append(f"<|im_start|>{m.role}\n{m.content.strip()}<|im_end|>\n")
        out.append(f"<|im_start|>{open_role}\n{prefill}")
        return "".join(out)
    # llama3 (BOS is added by the server's tokenizer)
    out = [f"<|start_header_id|>system<|end_header_id|>\n\n{system}<|eot_id|>"] if system else []
    for m in messages:
        out.append(f"<|start_header_id|>{m.role}<|end_header_id|>\n\n{m.content.strip()}<|eot_id|>")
    out.append(f"<|start_header_id|>{open_role}<|end_header_id|>\n\n{prefill}")
    return "".join(out)


def stop_strings(template: str, user_name: str, members: list[dict], speaker: dict, mode: str) -> list[str]:
    stops = ["<|eot_id|>", "<|start_header_id|>", "<|end_of_text|>"] if template != "chatml" else [
        "<|im_end|>", "<|im_start|>"]
    if mode != "impersonate":
        stops.append(f"\n{user_name}:")
        for m in members:
            if m["id"] != speaker["id"]:
                stops.append(f"\n{m['name']}:")
    return stops


def build_prompt(*, chat: dict, turns: list[dict], speaker: dict, members: list[dict], persona: dict | None,
                 user_name: str, gen: dict, style: dict, counter: TokenCounter, mode: str = "reply",
                 continue_text: str = "", upto_seq: int | None = None) -> BuiltPrompt:
    """Assemble the prompt for the next generation.

    mode: "reply" (new character message), "continue" (extend ``continue_text``),
          "greeting" (opening message), "impersonate" (suggest the user's next message).
    ``upto_seq``: only use turns with seq < upto_seq (used when regenerating a turn).
    """
    group = len(members) > 1
    names = {m["id"]: m["name"] for m in members}
    history: list[PromptMessage] = []
    for t in turns:
        if upto_seq is not None and t["seq"] >= upto_seq:
            break
        cands = t.get("candidates") or []
        if not cands:
            continue
        idx = min(t.get("primary_idx", 0), len(cands) - 1)
        content = clean_text(cands[idx].get("content", "")).strip()
        if not content:
            continue
        if t["author"] == "user":
            role = "user"
        else:
            role = "assistant"
            if group:
                content = f"{names.get(t.get('character_id'), speaker['name'])}: {content}"
        content = sub_macros(content, names.get(t.get("character_id"), speaker["name"]), user_name)
        history.append(PromptMessage(role, content, t["id"], bool(t.get("pinned"))))

    max_new = int(gen.get("max_tokens") or 500)
    if gen.get("reasoning") == "on" and mode in ("reply", "greeting"):
        max_new += int(gen.get("reasoning_budget") or 0)
    budget = int(gen.get("context_size") or 8192) - max_new - 48

    def assemble(pinned_overflow: list[str]) -> tuple[str, int]:
        sys_text = build_system_prompt(speaker=speaker, members=members, persona=persona, user_name=user_name,
                                       chat=chat, gen=gen, style=style, pinned_overflow=pinned_overflow, mode=mode)
        return sys_text, counter.count(sys_text) + 8

    system, sys_tokens = assemble([])
    # Walk back from the newest message, keeping as many as fit.
    kept: list[PromptMessage] = []
    used = sys_tokens
    for m in reversed(history):
        cost = counter.count(m.content) + 6
        if used + cost > budget and kept:
            break
        kept.append(m)
        used += cost
    kept.reverse()
    dropped = len(history) - len(kept)
    if dropped:
        overflow = [f"{'User' if m.role == 'user' else 'Character'}: {m.content}" for m in history[:dropped] if m.pinned]
        if overflow:
            system, sys_tokens = assemble(overflow)
            used = sys_tokens + sum(counter.count(m.content) + 6 for m in kept)
            while kept and used > budget:
                used -= counter.count(kept[0].content) + 6
                kept.pop(0)
                dropped += 1

    # Instruction / prefill for the turn being generated.
    prefill = ""
    open_role = "assistant"
    extra: list[PromptMessage] = []
    reasoning = gen.get("reasoning") == "on" and mode in ("reply", "greeting")
    if mode == "greeting":
        example = sub_macros(speaker.get("greeting", ""), speaker["name"], user_name).strip()
        note = f"[Start the roleplay. Write {speaker['name']}'s opening message to {user_name}."
        if example:
            note += f" Use this greeting as inspiration for tone and situation, but write a fresh variation:\n{example}"
        extra.append(PromptMessage("user", note + "]"))
    elif mode == "impersonate":
        open_role = "user"
    elif mode == "reply" and kept and kept[-1].role == "assistant" and not group:
        # The user sent nothing new: ask the character to carry on by themselves.
        # (In group chats characters may simply answer each other.)
        extra.append(PromptMessage("user", f"[{user_name} says nothing. Continue as {speaker['name']}.]"))

    if mode == "continue":
        prefill = (f"{speaker['name']}: " if group else "") + continue_text
    elif reasoning:
        prefill = "<think>\n"          # the model reasons first, then writes the reply
    elif group and mode in ("reply", "greeting"):
        prefill = f"{speaker['name']}:"

    template = gen.get("template") or "llama3"
    msgs = kept + extra
    text = render_template(template if template != "server" else "llama3", system, msgs, prefill, open_role)
    return BuiltPrompt(system=system, messages=msgs, prefill=prefill, prompt_tokens=counter.count(text),
                       dropped=dropped, text=text,
                       stop=stop_strings(template, user_name, members, speaker, mode))


# ------------------------------------------------------------------- reasoning
class ThinkSplitter:
    """Splits a streamed completion into reasoning (<think>...</think>) and visible text."""

    OPEN, CLOSE = "<think>", "</think>"

    def __init__(self, in_think: bool = False):
        self.in_think = in_think
        self.buf = ""
        self.started = in_think     # reasoning block already open (prefilled)
        self.content_started = False
        self.strip_next = False

    @staticmethod
    def _partial_suffix(text: str, tag: str) -> int:
        for k in range(min(len(tag) - 1, len(text)), 0, -1):
            if text.endswith(tag[:k]):
                return k
        return 0

    def feed(self, text: str) -> list[tuple[str, str]]:
        self.buf += text
        out: list[tuple[str, str]] = []
        while self.buf:
            if self.in_think:
                i = self.buf.find(self.CLOSE)
                if i >= 0:
                    if i:
                        out.append(("reasoning", self.buf[:i]))
                    self.buf = self.buf[i + len(self.CLOSE):]
                    self.in_think = False
                    self.strip_next = True
                    continue
                keep = self._partial_suffix(self.buf, self.CLOSE)
                emit = self.buf[: len(self.buf) - keep]
                if emit:
                    out.append(("reasoning", emit))
                self.buf = self.buf[len(emit):]
                break
            # visible text
            if not self.content_started and not self.started:
                stripped = self.buf.lstrip()
                if stripped.startswith(self.OPEN):
                    self.buf = stripped[len(self.OPEN):]
                    self.in_think = self.started = True
                    continue
                if stripped and self.OPEN.startswith(stripped):
                    break  # could still become "<think>"
            if self.strip_next:
                self.buf = self.buf.lstrip()
                if not self.buf:
                    break
                self.strip_next = False
            self.content_started = True
            out.append(("content", self.buf))
            self.buf = ""
        return out

    def flush(self) -> list[tuple[str, str]]:
        if not self.buf:
            return []
        kind = "reasoning" if self.in_think else "content"
        text, self.buf = self.buf, ""
        return [(kind, text)]


# ----------------------------------------------------------------------- client
class LLMError(Exception):
    pass


def detect_backend(model_entry: dict) -> str:
    """Guess the server type from one /v1/models entry."""
    owner = str(model_entry.get("owned_by") or "").lower()
    if "llama" in owner:
        return "llamacpp"
    if "vllm" in owner or isinstance(model_entry.get("max_model_len"), int):
        return "vllm"
    return "openai-compatible"


class LLMClient:
    """backend "auto" (and model None) are learned from /v1/models, and learned again whenever the
    server at base_url changes, e.g. when a notebook swaps llama.cpp for vLLM on the same port."""

    def __init__(self, base_url: str, model: str | None = None, api_key: str | None = None,
                 backend: str = "auto"):
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.api_key = api_key
        self.backend = backend
        self._auto_model = not model
        self._auto_backend = backend == "auto"
        headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
        self.http = httpx.AsyncClient(timeout=httpx.Timeout(connect=10, read=600, write=60, pool=30),
                                      headers=headers)
        self.max_model_len: int | None = None
        self.checked_at = 0.0           # time.monotonic() of the last successful /v1/models call

    async def close(self):
        await self.http.aclose()

    async def models(self) -> list[dict]:
        r = await self.http.get(f"{self.base_url}/models", timeout=5)
        r.raise_for_status()
        data = r.json().get("data", [])
        if data:
            first = data[0]
            if self._auto_model and first.get("id") != self.model:
                self.model = first.get("id")
                self.max_model_len = None       # a different model: learn its context size again
            if self._auto_backend:
                self.backend = detect_backend(first)
            mml = first.get("max_model_len")  # vLLM
            if not isinstance(mml, int):
                mml = (first.get("meta") or {}).get("n_ctx")  # llama.cpp: the context size of a slot
            if not isinstance(mml, int) and self.backend == "llamacpp":
                try:  # older llama.cpp builds report it in /props only
                    root = self.base_url[:-3] if self.base_url.endswith("/v1") else self.base_url
                    p = (await self.http.get(f"{root}/props", timeout=5)).json()
                    mml = (p.get("default_generation_settings") or {}).get("n_ctx") or p.get("n_ctx")
                except Exception:  # noqa: BLE001
                    mml = None
            if isinstance(mml, int) and mml > 0:
                self.max_model_len = mml
        self.checked_at = time.monotonic()
        return data

    def _sampling(self, gen: dict, max_tokens: int, stop: list[str], banned: list[str]) -> dict:
        p: dict[str, Any] = {
            "max_tokens": max_tokens,
            "temperature": float(gen.get("temperature", 1.0)),
            "top_p": float(gen.get("top_p", 1.0)),
            "stop": stop + [s for s in (gen.get("stop") or []) if s],
            "stream": True,
        }
        if gen.get("frequency_penalty"):
            p["frequency_penalty"] = float(gen["frequency_penalty"])
        if gen.get("presence_penalty"):
            p["presence_penalty"] = float(gen["presence_penalty"])
        if gen.get("seed") not in (None, "", -1):
            p["seed"] = int(gen["seed"])
        min_p = float(gen.get("min_p") or 0)
        top_k = int(gen.get("top_k") or 0)
        rep = float(gen.get("repetition_penalty") or 1.0)
        if self.backend in ("vllm", "llamacpp", "openai-compatible"):
            p["min_p"] = min_p
            if top_k > 0:
                p["top_k"] = top_k
        if self.backend == "vllm":
            p["repetition_penalty"] = rep
            p["skip_special_tokens"] = True
            if banned:
                p["bad_words"] = banned
        elif self.backend == "llamacpp":
            p["repeat_penalty"] = rep
            p["cache_prompt"] = True
            if banned:
                p["logit_bias"] = [[w, False] for w in banned] + [[" " + w, False] for w in banned]
        return p

    async def stream(self, prompt: BuiltPrompt, gen: dict, *, max_tokens: int,
                     banned: list[str] | None = None, use_chat_api: bool = False) -> AsyncIterator[dict]:
        """Yield {"text": str} chunks and finally {"finish_reason": str, "usage": {...}}."""
        if not self.model:
            try:
                await self.models()
            except Exception as e:  # noqa: BLE001
                raise LLMError(f"Model server is not reachable at {self.base_url} ({e})") from e
        payload = self._sampling(gen, max_tokens, prompt.stop, banned or [])
        payload["model"] = self.model
        if use_chat_api:
            msgs = [{"role": "system", "content": prompt.system}] + [
                {"role": m.role, "content": m.content} for m in prompt.messages]
            if prompt.prefill:
                msgs.append({"role": "assistant", "content": prompt.prefill})
                if self.backend == "vllm":
                    payload["continue_final_message"] = True
                    payload["add_generation_prompt"] = False
            payload["messages"] = msgs
            payload["stop"] = [s for s in payload["stop"] if not s.startswith("<|")]
            url = f"{self.base_url}/chat/completions"
        else:
            payload["prompt"] = prompt.text
            url = f"{self.base_url}/completions"
        payload["stream_options"] = {"include_usage": True}
        finish = None
        usage: dict = {}
        try:
            async with self.http.stream("POST", url, json=payload) as r:
                if r.status_code >= 400:
                    body = (await r.aread()).decode("utf-8", "replace")
                    try:
                        msg = json.loads(body)
                        msg = msg.get("error", msg)
                        msg = msg.get("message", msg) if isinstance(msg, dict) else msg
                    except ValueError:
                        msg = body[:500]
                    raise LLMError(f"Model server error {r.status_code}: {msg}")
                async for line in r.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if data == "[DONE]":
                        break
                    try:
                        obj = json.loads(data)
                    except ValueError:
                        continue
                    if obj.get("usage"):
                        usage = obj["usage"]
                    for ch in obj.get("choices") or []:
                        text = ch.get("text")
                        if text is None:
                            delta = ch.get("delta") or {}
                            text = delta.get("content") or ""
                            rc = delta.get("reasoning_content") or delta.get("reasoning")
                            if rc:
                                yield {"reasoning": rc}
                        if text:
                            yield {"text": text}
                        if ch.get("finish_reason"):
                            finish = ch["finish_reason"]
        except httpx.HTTPError as e:
            raise LLMError(f"Lost connection to the model server ({e.__class__.__name__}: {e})") from e
        yield {"finish_reason": finish or "stop", "usage": usage}
