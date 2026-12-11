"""Character chat web server.

Run:  uvicorn charchat.server:app --host 127.0.0.1 --port 7860

Environment:
  LLM_BASE_URL    OpenAI-compatible base URL (default http://127.0.0.1:8000/v1)
  LLM_BACKEND     auto | vllm | llamacpp | openai-compatible (sampler parameter names;
                  auto asks the server, default)
  LLM_MODEL       model id on the server (default: first model listed)
  LLM_API_KEY     bearer token for the model server (optional)
  MODEL_LABEL     display name of the model in the UI
  TOKENIZER_PATH  path to tokenizer.json for exact token counting (optional)
  CHAT_DATA_DIR   where the SQLite database and uploads live (default ./chat-data)
  APP_ACCESS_KEY  if set, the UI asks for this key (or accepts ?key=...)
  APP_NAME        brand shown in the UI (default "foxfire")
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import mimetypes
import os
import random
import re
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from . import cards
from .db import Database, new_id
from .llm import DEFAULT_GEN, STYLES, LLMClient, LLMError, ThinkSplitter, TokenCounter, build_prompt
from .seed import STARTER_CHARACTERS

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")

HERE = Path(__file__).resolve().parent
STATIC_DIR = HERE / "static"
DATA_DIR = Path(os.environ.get("CHAT_DATA_DIR", "./chat-data")).resolve()
MEDIA_DIR = DATA_DIR / "media"
ACCESS_KEY = os.environ.get("APP_ACCESS_KEY", "").strip()
APP_NAME = os.environ.get("APP_NAME", "foxfire")
MODEL_LABEL = os.environ.get("MODEL_LABEL", "")
COOKIE = "cc_session"
MAX_UPLOAD = 12 * 1024 * 1024

LIMITS = {  # same limits as popular hosted character sites
    "name": 20, "tagline": 50, "description": 500, "greeting": 4096, "definition": 32000,
    "system_prompt": 4000, "persona_name": 20, "persona_description": 2250, "memory": 2000,
    "scenario": 4000, "message": 16000,
}
RATING_REASONS = {"Boring", "Repetitive", "Bad memory", "Too short", "Too long", "Not true", "Out of character",
                  "Ends chat early"}
# Cloudflare quick tunnels buffer server-sent events, so browsers behind one stream over a WebSocket.
STREAM_TRANSPORT = os.environ.get("STREAM_TRANSPORT", "auto")   # auto | sse | ws

DEFAULT_PREFS = {
    "theme": "dark",
    "enter_to_send": True,
    "show_reasoning": True,
    "autoplay_voice": False,
    "font_size": "md",
    "chat_layout": "classic",   # classic: user on the right | stacked: everyone on the left
}

db: Database
llm: LLMClient
counter: TokenCounter


# ---------------------------------------------------------------------- helpers
def session_token() -> str:
    return hashlib.sha256(f"charchat:{ACCESS_KEY}".encode()).hexdigest()


def authed(request: Request) -> bool:
    if not ACCESS_KEY:
        return True
    token = request.cookies.get(COOKIE) or request.headers.get("x-access-token", "")
    return secrets.compare_digest(token, session_token()) or secrets.compare_digest(token, ACCESS_KEY)


def clip(value: Any, limit: int) -> str:
    return (value if isinstance(value, str) else "")[:limit]


def get_profile() -> dict:
    p = db.get_setting("profile") or {}
    return {"username": p.get("username") or "user", "display_name": p.get("display_name") or "",
            "avatar": p.get("avatar") or "", "bio": p.get("bio") or ""}


def get_gen_settings() -> dict:
    return {**DEFAULT_GEN, **(db.get_setting("gen") or {})}


def get_prefs() -> dict:
    return {**DEFAULT_PREFS, **(db.get_setting("prefs") or {})}


def muted_words() -> list[str]:
    return [w for w in (db.get_setting("muted_words") or []) if isinstance(w, str) and w.strip()]


def effective_gen(chat: dict) -> dict:
    gen = get_gen_settings()
    style = STYLES.get(chat.get("style") or "balanced", STYLES["balanced"])
    gen.update(style["params"])
    gen.update({k: v for k, v in ((chat.get("settings") or {}).get("gen") or {}).items() if k in DEFAULT_GEN})
    if llm.max_model_len:
        gen["context_size"] = min(int(gen.get("context_size") or llm.max_model_len), llm.max_model_len)
    return gen


def public_character(ch: dict | None) -> dict | None:
    return ch


def chat_bundle(chat_id: str) -> dict:
    chat = db.get_chat(chat_id)
    if not chat:
        raise HTTPException(404, "Chat not found")
    members = [c for c in (db.get_character(i) for i in chat["member_ids"]) if c]
    persona = db.get_persona(chat.get("persona_id"))
    gid = ACTIVE.get(chat_id)
    g = GENS.get(gid) if gid else None
    return {
        "chat": chat,
        "characters": members,
        "persona": persona,
        "turns": db.list_turns(chat_id),
        "active_generation": g.info() if g and not g.done else None,
    }


def user_name_for(chat: dict) -> tuple[str, dict | None]:
    persona = db.get_persona(chat.get("persona_id")) or None
    if persona:
        return persona["name"], persona
    prof = get_profile()
    name = prof["display_name"] or (prof["username"] if prof["username"] != "user" else "") or "User"
    return name, None


def check_media_url(url: str) -> str:
    if not url:
        return ""
    if url.startswith("gen:") and len(url) < 120:
        return url
    if re.fullmatch(r"/media/[A-Za-z0-9_-]+\.(png|jpe?g|gif|webp)", url):
        return url
    raise HTTPException(400, "Invalid image URL")


def save_media(raw: bytes) -> str:
    kind = None
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        kind = "png"
    elif raw[:3] == b"\xff\xd8\xff":
        kind = "jpg"
    elif raw[:6] in (b"GIF87a", b"GIF89a"):
        kind = "gif"
    elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        kind = "webp"
    if not kind:
        raise HTTPException(400, "Only PNG, JPEG, GIF or WebP images are supported")
    if len(raw) > MAX_UPLOAD:
        raise HTTPException(413, "Image is too large (max 12 MB)")
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{new_id()}.{kind}"
    (MEDIA_DIR / name).write_bytes(raw)
    return f"/media/{name}"


# ------------------------------------------------------------------ generation
class Generation:
    """One streamed model response. Runs independently of the HTTP request, so a
    closed tab or a dropped connection never loses the reply."""

    def __init__(self, *, chat_id: str, turn_id: str | None, candidate_id: str | None, mode: str,
                 base_content: str = "", base_reasoning: str = ""):
        self.id = new_id("g_")
        self.chat_id = chat_id
        self.turn_id = turn_id
        self.candidate_id = candidate_id
        self.mode = mode
        self.content = base_content
        self.reasoning = base_reasoning
        self.queues: list[asyncio.Queue] = []
        self.done = False
        self.stopped = False
        self.error: str | None = None
        self.finish_reason: str | None = None
        self.task: asyncio.Task | None = None
        self.started = time.time()
        self.first_token: float | None = None
        self.chunks = 0
        self.usage: dict = {}
        self.final: dict | None = None

    def info(self) -> dict:
        return {"id": self.id, "chat_id": self.chat_id, "turn_id": self.turn_id,
                "candidate_id": self.candidate_id, "mode": self.mode,
                "content": self.content, "reasoning": self.reasoning, "done": self.done}

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        self.queues.append(q)
        return q

    def emit(self, event: str, data: dict) -> None:
        for q in list(self.queues):
            q.put_nowait((event, data))


GENS: dict[str, Generation] = {}
ACTIVE: dict[str, str] = {}   # chat_id -> generation id


class PrefixStripper:
    """Drops a leading "Name:" that models sometimes write at the start of a reply."""

    def __init__(self, names: list[str], active: bool = True):
        self.active = active
        self.buf = ""
        alts = "|".join(re.escape(n) for n in names if n)
        self.rx = re.compile(rf"^\s*(?:\*\*)?(?:{alts})(?:\*\*)?\s*:\s*(?:\*\*)?\s*", re.I) if alts else None
        self.maxlen = max((len(n) for n in names), default=0) + 8

    def feed(self, text: str) -> str:
        if not self.active or not self.rx:
            return text
        self.buf += text
        stripped = self.buf.lstrip()
        if not stripped:
            return ""
        if len(stripped) < self.maxlen and "\n" not in stripped and ":" not in stripped:
            return ""  # wait: might still become "Name:"
        out = self.rx.sub("", stripped, count=1)
        self.active = False
        self.buf = ""
        return out

    def flush(self) -> str:
        if not self.active:
            return ""
        self.active = False
        out = self.rx.sub("", self.buf.lstrip(), count=1) if self.rx else self.buf
        self.buf = ""
        return out


async def run_generation(g: Generation, prompt, gen: dict, speaker: dict) -> None:
    max_tokens = int(gen.get("max_tokens") or 500)
    if g.mode in ("reply", "greeting") and gen.get("reasoning") == "on":
        max_tokens += int(gen.get("reasoning_budget") or 0)
    in_think = "<think>" in prompt.prefill and "</think>" not in prompt.prefill
    splitter = ThinkSplitter(in_think=in_think)
    names = [speaker["name"]] if g.mode != "impersonate" else []
    stripper = PrefixStripper(names, active=(g.mode in ("reply", "greeting") or
                                              (g.mode == "continue" and not g.content)))
    last_save = time.time()
    use_chat_api = gen.get("template") == "server"

    def handle(kind: str, piece: str) -> None:
        if not piece:
            return
        if kind == "reasoning":
            g.reasoning += piece
            g.emit("delta", {"reasoning": piece})
        else:
            piece = stripper.feed(piece)
            if piece:
                g.content += piece
                g.emit("delta", {"content": piece})

    try:
        async for ev in llm.stream(prompt, gen, max_tokens=max_tokens, banned=muted_words(),
                                   use_chat_api=use_chat_api):
            if g.stopped:
                break
            if "reasoning" in ev:
                handle("reasoning", ev["reasoning"])
            if "text" in ev:
                if g.first_token is None:
                    g.first_token = time.time()
                g.chunks += 1
                for kind, piece in splitter.feed(ev["text"]):
                    handle(kind, piece)
            if "finish_reason" in ev:
                g.finish_reason = ev["finish_reason"]
                g.usage = ev.get("usage") or {}
            if g.candidate_id and time.time() - last_save > 1.5:
                last_save = time.time()
                db.update_candidate(g.candidate_id, content=g.content, reasoning=g.reasoning)
        for kind, piece in splitter.flush():
            handle(kind, piece)
        tail = stripper.flush()
        if tail:
            g.content += tail
            g.emit("delta", {"content": tail})
    except LLMError as e:
        g.error = str(e)
    except asyncio.CancelledError:
        g.stopped = True
    except Exception as e:  # noqa: BLE001 - surface anything to the UI
        g.error = f"{e.__class__.__name__}: {e}"
    finally:
        await finish_generation(g)


async def finish_generation(g: Generation) -> None:
    elapsed = time.time() - g.started
    completion_tokens = (g.usage or {}).get("completion_tokens") or g.chunks
    gen_time = time.time() - (g.first_token or g.started)
    meta = {
        "finish_reason": "stopped" if g.stopped else (g.finish_reason or ("error" if g.error else "stop")),
        "tokens": completion_tokens,
        "prompt_tokens": (g.usage or {}).get("prompt_tokens"),
        "seconds": round(elapsed, 2),
        "tps": round(completion_tokens / gen_time, 1) if gen_time > 0.05 and completion_tokens else None,
        "model": MODEL_LABEL or llm.model,
    }
    content = g.content.rstrip()
    if g.candidate_id:
        if not content.strip() and not g.reasoning.strip():
            db.delete_candidate(g.candidate_id)
            g.final = None
        else:
            db.update_candidate(g.candidate_id, content=content, reasoning=g.reasoning.strip(),
                                is_final=True, meta=meta)
            g.final = db.get_candidate(g.candidate_id)
        db.touch_chat(g.chat_id)
    g.done = True
    if ACTIVE.get(g.chat_id) == g.id:
        ACTIVE.pop(g.chat_id, None)
    turn = db.get_turn(g.turn_id) if g.turn_id else None
    payload = {"generation_id": g.id, "turn": turn, "candidate": g.final, "content": content,
               "reasoning": g.reasoning, "meta": meta, "error": g.error}
    g.emit("error" if g.error else "done", payload)
    asyncio.get_running_loop().call_later(120, GENS.pop, g.id, None)


def sse(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def sse_events(g: Generation, q: asyncio.Queue, start: dict | None):
    try:
        yield sse("start", start or {"generation": g.info()})
        while True:
            try:
                event, data = await asyncio.wait_for(q.get(), timeout=10)
            except asyncio.TimeoutError:
                yield ": keep-alive\n\n"
                continue
            yield sse(event, data)
            if event in ("done", "error"):
                return
    finally:
        if q in g.queues:
            g.queues.remove(q)


def stream_response(g: Generation, q: asyncio.Queue, start: dict | None) -> StreamingResponse:
    return StreamingResponse(sse_events(g, q, start), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"})


def pick_speaker(members: list[dict], turns: list[dict], text: str) -> dict:
    if len(members) == 1:
        return members[0]
    low = (text or "").lower()
    last_char = next((t.get("character_id") for t in reversed(turns) if t["author"] == "char"), None)
    mentioned = [m for m in members if re.search(rf"\b{re.escape(m['name'].split()[0].lower())}\b", low)]
    mentioned = [m for m in mentioned if m["id"] != last_char] or mentioned
    if mentioned:
        return mentioned[0]
    last_seq = {m["id"]: -1 for m in members}
    for t in turns:
        if t["author"] == "char" and t.get("character_id") in last_seq:
            last_seq[t["character_id"]] = t["seq"]
    return min(members, key=lambda m: (last_seq[m["id"]], random.random()))


def start_generation(*, chat: dict, speaker: dict, mode: str, turn: dict | None, candidate: dict | None,
                     upto_seq: int | None, start_payload: dict, base_content: str = "",
                     base_reasoning: str = "", request: Request | None = None) -> Response:
    members = [c for c in (db.get_character(i) for i in chat["member_ids"]) if c] or [speaker]
    user_name, persona = user_name_for(chat)
    gen = effective_gen(chat)
    style = STYLES.get(chat.get("style") or "balanced", STYLES["balanced"])
    continue_prefill = ""
    if mode == "continue":
        group = len(members) > 1
        if base_reasoning and not base_content:
            continue_prefill = f"<think>\n{base_reasoning}"
        else:
            if base_reasoning:
                continue_prefill = f"<think>\n{base_reasoning}\n</think>\n\n"
            continue_prefill += (f"{speaker['name']}: " if group else "") + base_content
    prompt = build_prompt(chat=chat, turns=db.list_turns(chat["id"]), speaker=speaker, members=members,
                          persona=persona, user_name=user_name, gen=gen, style=style, counter=counter,
                          mode=mode, continue_text=continue_prefill, upto_seq=upto_seq)
    g = Generation(chat_id=chat["id"], turn_id=turn["id"] if turn else None,
                   candidate_id=candidate["id"] if candidate else None, mode=mode,
                   base_content=base_content, base_reasoning=base_reasoning)
    GENS[g.id] = g
    if mode != "impersonate":
        ACTIVE[chat["id"]] = g.id
    q = g.subscribe()
    start_payload = {**start_payload, "generation": g.info(),
                     "prompt": {"tokens": prompt.prompt_tokens, "dropped_messages": prompt.dropped,
                                "context_size": gen.get("context_size")}}
    g.task = asyncio.create_task(run_generation(g, prompt, gen, speaker))
    if request is not None and request.headers.get("x-stream") == "ws":
        # The client follows the generation on /api/generations/{id}/ws instead.
        g.queues.remove(q)
        return JSONResponse(start_payload)
    return stream_response(g, q, start_payload)


def ensure_idle(chat_id: str) -> None:
    gid = ACTIVE.get(chat_id)
    if gid and gid in GENS and not GENS[gid].done:
        raise HTTPException(409, "A reply is still being generated in this chat.")


async def refresh_model_info() -> None:
    """Learn the server's model and context length before building a prompt (best effort).

    Checked again after a while, because the model server behind LLM_BASE_URL can be swapped."""
    if llm.max_model_len is None or not llm.model or time.monotonic() - llm.checked_at > 30:
        try:
            await llm.models()
        except Exception:  # noqa: BLE001 - reported by the stream call instead
            pass


# ------------------------------------------------------------------------- app
@asynccontextmanager
async def lifespan(_: FastAPI):
    global db, llm, counter
    db = Database(DATA_DIR / "chat.db")
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    if not db.get_setting("seeded_v1"):
        for ch in STARTER_CHARACTERS:
            if not db.get_character(ch["id"]):
                db.create_character({**ch, "creator": APP_NAME, "visibility": "public"}, cid=ch["id"], builtin=True)
        db.set_setting("seeded_v1", True)
    llm = LLMClient(os.environ.get("LLM_BASE_URL", "http://127.0.0.1:8000/v1"),
                    model=os.environ.get("LLM_MODEL") or None,
                    api_key=os.environ.get("LLM_API_KEY") or None,
                    backend=os.environ.get("LLM_BACKEND", "auto"))
    counter = TokenCounter(os.environ.get("TOKENIZER_PATH") or None)
    yield
    await llm.close()


app = FastAPI(title="Character Chat", lifespan=lifespan, docs_url=None, redoc_url=None)


@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    protected = path.startswith("/api/") or path.startswith("/media/")
    if protected and path not in ("/api/auth",) and not authed(request):
        return JSONResponse({"detail": "Access key required"}, status_code=401)
    response = await call_next(request)
    if path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-cache"
    return response


# ------------------------------------------------------------------- auth/meta
def stream_transport(request: Request) -> str:
    if STREAM_TRANSPORT in ("sse", "ws"):
        return STREAM_TRANSPORT
    return "ws" if request.headers.get("cf-ray") else "sse"


@app.get("/api/auth")
async def auth_status(request: Request):
    return {"required": bool(ACCESS_KEY), "ok": authed(request), "app_name": APP_NAME,
            "stream": stream_transport(request)}


@app.post("/api/auth")
async def auth_login(request: Request):
    body = await request.json()
    key = str(body.get("key", "")).strip()
    if not ACCESS_KEY or not secrets.compare_digest(key, ACCESS_KEY):
        raise HTTPException(401, "Wrong access key")
    resp = JSONResponse({"ok": True})
    set_cookie(resp, request)
    return resp


def set_cookie(resp: Response, request: Request) -> None:
    secure = request.headers.get("x-forwarded-proto", request.url.scheme) == "https"
    resp.set_cookie(COOKIE, session_token(), max_age=60 * 60 * 24 * 30, httponly=True, samesite="lax",
                    secure=secure)


_status_cache: dict[str, Any] = {"t": 0.0, "v": None}


async def llm_status() -> dict:
    if time.time() - _status_cache["t"] < 4 and _status_cache["v"]:
        return _status_cache["v"]
    try:
        models = await llm.models()
        v = {"ready": True, "model": llm.model, "max_model_len": llm.max_model_len,
             "models": [m.get("id") for m in models]}
    except Exception as e:  # noqa: BLE001
        v = {"ready": False, "error": str(e)[:300], "model": llm.model}
    v.update(label=MODEL_LABEL or llm.model or "", backend=llm.backend, base_url=llm.base_url,
             exact_tokens=counter.exact)
    _status_cache.update(t=time.time(), v=v)
    return v


@app.get("/api/status")
async def status():
    return {**(await llm_status()), "generating": len(ACTIVE)}


@app.get("/api/bootstrap")
async def bootstrap():
    return {
        "app_name": APP_NAME,
        "profile": get_profile(),
        "gen": get_gen_settings(),
        "defaults": DEFAULT_GEN,
        "prefs": get_prefs(),
        "muted_words": muted_words(),
        "styles": {k: {"label": v["label"], "description": v["description"], "params": v["params"]}
                   for k, v in STYLES.items()},
        "limits": LIMITS,
        "characters": db.list_characters(),
        "personas": db.list_personas(),
        "chats": db.list_chats(limit=100),
        "status": await llm_status(),
    }


# -------------------------------------------------------------- profile/settings
@app.get("/api/profile")
async def profile_get():
    return get_profile()


@app.patch("/api/profile")
async def profile_patch(request: Request):
    body = await request.json()
    prof = get_profile()
    if "username" in body:
        u = re.sub(r"[^A-Za-z0-9_.-]", "", str(body["username"]))[:24]
        prof["username"] = u or prof["username"]
    if "display_name" in body:
        prof["display_name"] = clip(body["display_name"], 40)
    if "bio" in body:
        prof["bio"] = clip(body["bio"], 500)
    if "avatar" in body:
        prof["avatar"] = check_media_url(body["avatar"] or "")
    db.set_setting("profile", prof)
    return prof


@app.get("/api/settings")
async def settings_get():
    return {"gen": get_gen_settings(), "prefs": get_prefs(), "muted_words": muted_words(), "defaults": DEFAULT_GEN}


@app.patch("/api/settings")
async def settings_patch(request: Request):
    body = await request.json()
    if isinstance(body.get("gen"), dict):
        gen = db.get_setting("gen") or {}
        for k, v in body["gen"].items():
            if k in DEFAULT_GEN:
                gen[k] = v
        db.set_setting("gen", gen)
    if isinstance(body.get("prefs"), dict):
        prefs = db.get_setting("prefs") or {}
        prefs.update({k: v for k, v in body["prefs"].items() if k in DEFAULT_PREFS})
        db.set_setting("prefs", prefs)
    if isinstance(body.get("muted_words"), list):
        words = sorted({str(w).strip()[:40] for w in body["muted_words"] if str(w).strip()})[:100]  # vLLM allows 128
        db.set_setting("muted_words", words)
    if body.get("reset_gen"):
        db.set_setting("gen", {})
    return await settings_get()


# ------------------------------------------------------------------ characters
def character_payload(body: dict, partial: bool = False) -> dict:
    out: dict[str, Any] = {}
    for f in ("name", "tagline", "description", "greeting", "definition", "system_prompt"):
        if f in body:
            out[f] = clip(body[f], LIMITS[f]).strip() if f != "greeting" else clip(body[f], LIMITS[f])
    if "avatar" in body:
        out["avatar"] = check_media_url(body.get("avatar") or "")
    if "tags" in body and isinstance(body["tags"], list):
        out["tags"] = [clip(t, 30).strip() for t in body["tags"] if str(t).strip()][:12]
    if "alt_greetings" in body and isinstance(body["alt_greetings"], list):
        out["alt_greetings"] = [clip(t, LIMITS["greeting"]) for t in body["alt_greetings"] if str(t).strip()][:30]
    if "visibility" in body:
        out["visibility"] = body["visibility"] if body["visibility"] in ("public", "unlisted", "private") else "private"
    for f in ("dynamic_greeting", "definition_private"):
        if f in body:
            out[f] = bool(body[f])
    if "voice" in body and isinstance(body["voice"], dict):
        out["voice"] = {k: body["voice"][k] for k in ("name", "rate", "pitch", "lang") if k in body["voice"]}
    if not partial and not out.get("name"):
        raise HTTPException(400, "Character name is required")
    if "name" in out and not out["name"]:
        raise HTTPException(400, "Character name is required")
    return out


@app.get("/api/characters")
async def characters_list(q: str = "", tag: str = "", mine: int = 0, liked: int = 0):
    chars = db.list_characters()
    if q:
        terms = q.lower().split()
        def hit(c):
            hay = " ".join([c["name"], c["tagline"], c["description"], " ".join(c["tags"]), c["creator"]]).lower()
            return all(t in hay for t in terms)
        chars = [c for c in chars if hit(c)]
        chars.sort(key=lambda c: (q.lower() not in c["name"].lower(), -c["interactions"]))
    if tag:
        chars = [c for c in chars if tag.lower() in (t.lower() for t in c["tags"])]
    if mine:
        chars = [c for c in chars if not c["builtin"]]
    if liked:
        chars = [c for c in chars if c["liked"]]
    return chars


@app.post("/api/characters")
async def characters_create(request: Request):
    body = await request.json()
    data = character_payload(body)
    data["creator"] = get_profile()["username"]
    return db.create_character(data)


@app.get("/api/characters/{cid}")
async def characters_get(cid: str):
    ch = db.get_character(cid)
    if not ch:
        raise HTTPException(404, "Character not found")
    ch["chat_count"] = len(db.list_chats(character_id=cid))
    return ch


@app.patch("/api/characters/{cid}")
async def characters_update(cid: str, request: Request):
    if not db.get_character(cid):
        raise HTTPException(404, "Character not found")
    data = character_payload(await request.json(), partial=True)
    return db.update_character(cid, data)


@app.delete("/api/characters/{cid}")
async def characters_delete(cid: str):
    for chat in db.list_chats(character_id=cid):
        ensure_idle(chat["id"])
    db.delete_character(cid)
    return {"ok": True}


@app.post("/api/characters/{cid}/like")
async def characters_like(cid: str, request: Request):
    body = await request.json()
    if not db.get_character(cid):
        raise HTTPException(404, "Character not found")
    db.set_character_flag(cid, liked=bool(body.get("liked", True)))
    return db.get_character(cid)


@app.post("/api/characters/{cid}/duplicate")
async def characters_duplicate(cid: str):
    ch = db.get_character(cid)
    if not ch:
        raise HTTPException(404, "Character not found")
    data = {k: ch[k] for k in ch if k in ("tagline", "description", "greeting", "alt_greetings", "definition",
                                           "system_prompt", "avatar", "tags", "dynamic_greeting", "voice")}
    data.update(name=(ch["name"] + " (copy)")[:LIMITS["name"]], visibility="private",
                creator=get_profile()["username"])
    return db.create_character(data)


@app.get("/api/characters/{cid}/export")
async def characters_export(cid: str, format: str = "json"):
    ch = db.get_character(cid)
    if not ch:
        raise HTTPException(404, "Character not found")
    if ch.get("definition_private"):
        ch = {**ch, "definition": ""}
    card = cards.character_to_card(ch)
    safe = re.sub(r"[^A-Za-z0-9_-]+", "_", ch["name"]).strip("_") or "character"
    if format == "png" and ch["avatar"].startswith("/media/") and ch["avatar"].endswith(".png"):
        raw = (MEDIA_DIR / ch["avatar"].rsplit("/", 1)[1]).read_bytes()
        return Response(cards.card_png(raw, card), media_type="image/png",
                        headers={"Content-Disposition": f'attachment; filename="{safe}.png"'})
    return Response(json.dumps(card, ensure_ascii=False, indent=2), media_type="application/json",
                    headers={"Content-Disposition": f'attachment; filename="{safe}.json"'})


@app.post("/api/characters/import")
async def characters_import(request: Request):
    raw = await request.body()
    if len(raw) > MAX_UPLOAD * 2:
        raise HTTPException(413, "File too large")
    try:
        data, avatar_png = cards.parse_card(raw)
    except (ValueError, KeyError) as e:
        raise HTTPException(400, str(e)) from e
    data = character_payload(data)
    if avatar_png:
        data["avatar"] = save_media(avatar_png)
    data["creator"] = data.get("creator") or get_profile()["username"]
    return db.create_character(data)


# -------------------------------------------------------------------- personas
@app.get("/api/personas")
async def personas_list():
    return db.list_personas()


def persona_payload(body: dict) -> dict:
    out: dict[str, Any] = {}
    if "name" in body:
        out["name"] = clip(body["name"], LIMITS["persona_name"]).strip()
        if not out["name"]:
            raise HTTPException(400, "Persona name is required")
    if "description" in body:
        out["description"] = clip(body["description"], LIMITS["persona_description"])
    if "avatar" in body:
        out["avatar"] = check_media_url(body.get("avatar") or "")
    if "is_default" in body:
        out["is_default"] = bool(body["is_default"])
    return out


@app.post("/api/personas")
async def personas_create(request: Request):
    data = persona_payload(await request.json())
    if not data.get("name"):
        raise HTTPException(400, "Persona name is required")
    return db.create_persona(data)


@app.patch("/api/personas/{pid}")
async def personas_update(pid: str, request: Request):
    if not db.get_persona(pid):
        raise HTTPException(404, "Persona not found")
    return db.update_persona(pid, persona_payload(await request.json()))


@app.delete("/api/personas/{pid}")
async def personas_delete(pid: str):
    db.delete_persona(pid)
    return {"ok": True}


# ----------------------------------------------------------------------- media
@app.post("/api/upload")
async def upload(request: Request):
    raw = await request.body()
    return {"url": save_media(raw)}


@app.get("/media/{name}")
async def media(name: str):
    if not re.fullmatch(r"[A-Za-z0-9_-]+\.(png|jpe?g|gif|webp)", name):
        raise HTTPException(404)
    path = MEDIA_DIR / name
    if not path.exists():
        raise HTTPException(404)
    return FileResponse(path, headers={"Cache-Control": "private, max-age=31536000, immutable"})


# ----------------------------------------------------------------------- chats
@app.get("/api/chats")
async def chats_list(character_id: str = "", limit: int = 100):
    return db.list_chats(character_id=character_id or None, limit=max(1, min(limit, 500)))


@app.post("/api/chats")
async def chats_create(request: Request):
    body = await request.json()
    ids = body.get("character_ids") or ([body["character_id"]] if body.get("character_id") else [])
    members = [db.get_character(i) for i in ids]
    if not members or any(m is None for m in members):
        raise HTTPException(400, "Unknown character")
    persona_id = body.get("persona_id")
    if persona_id and not db.get_persona(persona_id):
        persona_id = None
    if not persona_id:
        d = db.default_persona()
        persona_id = d["id"] if d else None
    chat = db.create_chat([m["id"] for m in members], persona_id=persona_id,
                          style=body.get("style") if body.get("style") in STYLES else "balanced",
                          title=clip(body.get("title"), 80), scenario=clip(body.get("scenario"), LIMITS["scenario"]))
    if body.get("with_greeting", True):
        for m in members:
            if m["dynamic_greeting"] and len(members) == 1:
                continue  # generated by the client via /greet
            greeting = m["greeting"].strip()
            if greeting:
                db.add_turn(chat["id"], "char", greeting, character_id=m["id"],
                            extra_candidates=[g for g in (m.get("alt_greetings") or []) if g.strip()])
    return chat_bundle(chat["id"])


@app.get("/api/chats/{chat_id}")
async def chats_get(chat_id: str):
    return chat_bundle(chat_id)


@app.patch("/api/chats/{chat_id}")
async def chats_update(chat_id: str, request: Request):
    chat = db.get_chat(chat_id)
    if not chat:
        raise HTTPException(404, "Chat not found")
    body = await request.json()
    data: dict[str, Any] = {}
    if "title" in body:
        data["title"] = clip(body["title"], 80)
    if "memory" in body:
        data["memory"] = clip(body["memory"], LIMITS["memory"])
    if "scenario" in body:
        data["scenario"] = clip(body["scenario"], LIMITS["scenario"])
    if "style" in body and body["style"] in STYLES:
        data["style"] = body["style"]
    if "persona_id" in body:
        pid = body["persona_id"]
        data["persona_id"] = pid if pid and db.get_persona(pid) else None
    if "background" in body:
        data["background"] = check_media_url(body.get("background") or "")
    if "settings" in body and isinstance(body["settings"], dict):
        settings = chat.get("settings") or {}
        if isinstance(body["settings"].get("gen"), dict):
            settings["gen"] = {k: v for k, v in body["settings"]["gen"].items() if k in DEFAULT_GEN and v is not None}
        for k in ("background_dim", "auto_play"):
            if k in body["settings"]:
                settings[k] = body["settings"][k]
        data["settings"] = settings
    if data:
        db.update_chat(chat_id, data, touch=False)
    if isinstance(body.get("member_ids"), list):
        ids = [i for i in body["member_ids"] if db.get_character(i)]
        if not ids:
            raise HTTPException(400, "A chat needs at least one character")
        db.set_chat_members(chat_id, ids)
    return chat_bundle(chat_id)


@app.delete("/api/chats/{chat_id}")
async def chats_delete(chat_id: str):
    ensure_idle(chat_id)
    db.delete_chat(chat_id)
    return {"ok": True}


@app.get("/api/chats/{chat_id}/export")
async def chats_export(chat_id: str, format: str = "txt"):
    b = chat_bundle(chat_id)
    names = {c["id"]: c["name"] for c in b["characters"]}
    user_name, _ = user_name_for(b["chat"])
    title = b["chat"]["title"] or ", ".join(names.values())
    safe = re.sub(r"[^A-Za-z0-9_-]+", "_", title).strip("_") or "chat"
    if format == "json":
        return Response(json.dumps(b, ensure_ascii=False, indent=2), media_type="application/json",
                        headers={"Content-Disposition": f'attachment; filename="{safe}.json"'})
    lines = [f"# {title}", ""] if format == "md" else []
    for t in b["turns"]:
        if not t["candidates"]:
            continue
        c = t["candidates"][min(t["primary_idx"], len(t["candidates"]) - 1)]
        who = user_name if t["author"] == "user" else names.get(t["character_id"], "Character")
        lines.append(f"**{who}:** {c['content']}" if format == "md" else f"{who}: {c['content']}")
        lines.append("")
    return Response("\n".join(lines), media_type="text/plain; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{safe}.{"md" if format == "md" else "txt"}"'})


# -------------------------------------------------------------------- messages
@app.get("/api/chats/{chat_id}/context")
async def chat_context(chat_id: str):
    """How the model's context window is spent on the next reply (the Memory panel's meter)."""
    chat, members = load_chat_members(chat_id)
    await refresh_model_info()
    user_name, persona = user_name_for(chat)
    gen = effective_gen(chat)
    style = STYLES.get(chat.get("style") or "balanced", STYLES["balanced"])
    turns = db.list_turns(chat_id)
    speaker = members[0] if len(members) == 1 else pick_speaker(members, turns, "")
    prompt = build_prompt(chat=chat, turns=turns, speaker=speaker, members=members, persona=persona,
                          user_name=user_name, gen=gen, style=style, counter=counter, mode="reply")
    count = counter.count
    kept_ids = {m.turn_id for m in prompt.messages if m.turn_id}
    overflow = 0
    for t in turns:
        if t.get("pinned") and t["id"] not in kept_ids and t.get("candidates"):
            idx = min(t.get("primary_idx", 0), len(t["candidates"]) - 1)
            overflow += count(t["candidates"][idx].get("content", "")) + 4
    notes = sum(count(chat.get(k) or "") + 12 for k in ("memory", "scenario") if (chat.get(k) or "").strip())
    system = count(prompt.system) + 8
    pinned = overflow + sum(count(m.content) + 6 for m in prompt.messages if m.pinned)
    messages = sum(count(m.content) + 6 for m in prompt.messages if not m.pinned)
    reserved = int(gen.get("max_tokens") or 500)
    if gen.get("reasoning") == "on":
        reserved += int(gen.get("reasoning_budget") or 0)
    return {
        "context_size": int(gen.get("context_size") or 8192),
        "reserved": reserved,
        "parts": {"setup": max(0, system - notes - overflow), "notes": notes, "pinned": pinned, "messages": messages},
        "dropped": prompt.dropped,
        "messages_total": sum(1 for t in turns if t.get("candidates")),
        "exact": counter.exact,
    }


def load_chat_members(chat_id: str) -> tuple[dict, list[dict]]:
    chat = db.get_chat(chat_id)
    if not chat:
        raise HTTPException(404, "Chat not found")
    members = [c for c in (db.get_character(i) for i in chat["member_ids"]) if c]
    if not members:
        raise HTTPException(400, "This chat has no characters")
    return chat, members


@app.post("/api/chats/{chat_id}/messages")
async def send_message(chat_id: str, request: Request):
    """Send a user message (optional) and stream the character's reply."""
    chat, members = load_chat_members(chat_id)
    await refresh_model_info()
    ensure_idle(chat_id)
    body = await request.json()
    text = clip(body.get("text"), LIMITS["message"]).strip()
    turns = db.list_turns(chat_id)
    speaker = next((m for m in members if m["id"] == body.get("speaker_id")), None) or pick_speaker(members, turns, text)
    user_turn = None
    if text:
        user_turn = db.add_turn(chat_id, "user", text)
        db.bump_interactions(speaker["id"])
    char_turn = db.add_turn(chat_id, "char", "", character_id=speaker["id"], is_final=False)
    cand = char_turn["candidates"][0]
    return start_generation(chat=chat, speaker=speaker, mode="reply", turn=char_turn, candidate=cand,
                            upto_seq=char_turn["seq"],
                            start_payload={"user_turn": user_turn, "turn": char_turn}, request=request)


@app.post("/api/chats/{chat_id}/greet")
async def greet(chat_id: str, request: Request):
    """Generate a fresh opening message (dynamic greetings)."""
    chat, members = load_chat_members(chat_id)
    await refresh_model_info()
    ensure_idle(chat_id)
    body = await request.json() if (await request.body()) else {}
    speaker = next((m for m in members if m["id"] == body.get("speaker_id")), members[0])
    turns = db.list_turns(chat_id)
    if turns and turns[0]["author"] == "char" and len(turns) == 1:
        turn = turns[0]
        cand = db.add_candidate(turn["id"], "", is_final=False)
        turn = db.get_turn(turn["id"])
    else:
        turn = db.add_turn(chat_id, "char", "", character_id=speaker["id"], is_final=False)
        cand = turn["candidates"][0]
    return start_generation(chat=chat, speaker=speaker, mode="greeting", turn=turn, candidate=cand,
                            upto_seq=turn["seq"], start_payload={"turn": turn}, request=request)


def _turn_and_chat(turn_id: str) -> tuple[dict, dict, list[dict]]:
    turn = db.get_turn(turn_id)
    if not turn:
        raise HTTPException(404, "Message not found")
    chat, members = load_chat_members(turn["chat_id"])
    return turn, chat, members


@app.post("/api/turns/{turn_id}/regenerate")
async def regenerate(turn_id: str, request: Request):
    """Swipe right past the last candidate: generate a new alternative reply."""
    turn, chat, members = _turn_and_chat(turn_id)
    await refresh_model_info()
    ensure_idle(chat["id"])
    if turn["author"] != "char":
        raise HTTPException(400, "Only character messages can be regenerated")
    if len(turn["candidates"]) >= 50:
        raise HTTPException(400, "Too many alternatives for this message (max 50)")
    speaker = next((m for m in members if m["id"] == turn["character_id"]), members[0])
    turns = db.list_turns(chat["id"])
    first = turns and turns[0]["id"] == turn_id
    mode = "greeting" if first else "reply"
    cand = db.add_candidate(turn_id, "", is_final=False)
    turn = db.get_turn(turn_id)
    return start_generation(chat=chat, speaker=speaker, mode=mode, turn=turn, candidate=cand,
                            upto_seq=turn["seq"], start_payload={"turn": turn}, request=request)


@app.post("/api/turns/{turn_id}/continue")
async def continue_turn(turn_id: str, request: Request):
    """Ask the character to keep writing the shown message."""
    turn, chat, members = _turn_and_chat(turn_id)
    await refresh_model_info()
    ensure_idle(chat["id"])
    if turn["author"] != "char":
        raise HTTPException(400, "Only character messages can be continued")
    cand = turn["candidates"][min(turn["primary_idx"], len(turn["candidates"]) - 1)]
    speaker = next((m for m in members if m["id"] == turn["character_id"]), members[0])
    db.update_candidate(cand["id"], is_final=False)
    return start_generation(chat=chat, speaker=speaker, mode="continue", turn=turn, candidate=cand,
                            upto_seq=turn["seq"], start_payload={"turn": turn},
                            base_content=cand["content"], base_reasoning=cand["reasoning"], request=request)


@app.post("/api/chats/{chat_id}/impersonate")
async def impersonate(chat_id: str, request: Request):
    """Suggest the user's next message (not saved)."""
    chat, members = load_chat_members(chat_id)
    await refresh_model_info()
    turns = db.list_turns(chat_id)
    speaker = pick_speaker(members, turns, "")
    return start_generation(chat=chat, speaker=speaker, mode="impersonate", turn=None, candidate=None,
                            upto_seq=None, start_payload={}, request=request)


def follow(g: Generation) -> asyncio.Queue:
    """Subscribe to a generation; a finished one gets its final event replayed."""
    q = g.subscribe()
    if g.done:
        q.put_nowait(("error" if g.error else "done",
                      {"generation_id": g.id, "turn": db.get_turn(g.turn_id) if g.turn_id else None,
                       "candidate": g.final, "content": g.content, "reasoning": g.reasoning, "error": g.error}))
    return q


@app.get("/api/generations/{gid}/events")
async def generation_events(gid: str):
    g = GENS.get(gid)
    if not g:
        raise HTTPException(404, "Generation finished or not found")
    return stream_response(g, follow(g), {"generation": g.info(), "resumed": True})


@app.websocket("/api/generations/{gid}/ws")
async def generation_ws(ws: WebSocket, gid: str):
    """Stream one generation over a WebSocket (used behind proxies that buffer SSE)."""
    if ACCESS_KEY:
        token = ws.cookies.get(COOKIE) or ws.headers.get("x-access-token", "") or ws.query_params.get("token", "")
        if not (secrets.compare_digest(token, session_token()) or secrets.compare_digest(token, ACCESS_KEY)):
            await ws.close(code=4401)
            return
    await ws.accept()
    g = GENS.get(gid)
    if not g:
        await ws.send_json({"event": "error", "data": {"gone": True, "error": "Generation finished or not found"}})
        await ws.close()
        return
    q = follow(g)
    try:
        await ws.send_json({"event": "start", "data": {"generation": g.info(), "resumed": True}})
        while True:
            try:
                event, data = await asyncio.wait_for(q.get(), timeout=10)
            except asyncio.TimeoutError:
                await ws.send_json({"event": "ping", "data": {}})
                continue
            await ws.send_json({"event": event, "data": data})
            if event in ("done", "error"):
                break
        await ws.close()
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        if q in g.queues:
            g.queues.remove(q)


@app.post("/api/generations/{gid}/stop")
async def generation_stop(gid: str):
    g = GENS.get(gid)
    if g and not g.done:
        g.stopped = True
        if g.task:
            g.task.cancel()
    return {"ok": True}


@app.post("/api/chats/{chat_id}/stop")
async def chat_stop(chat_id: str):
    gid = ACTIVE.get(chat_id)
    if gid:
        return await generation_stop(gid)
    return {"ok": True}


# ----------------------------------------------------------------- turn edits
@app.patch("/api/turns/{turn_id}")
async def turn_update(turn_id: str, request: Request):
    turn, chat, _ = _turn_and_chat(turn_id)
    body = await request.json()
    if "primary_idx" in body:
        idx = int(body["primary_idx"])
        if not 0 <= idx < len(turn["candidates"]):
            raise HTTPException(400, "No such alternative")
        db.set_primary(turn_id, idx)
    if "content" in body:
        ensure_idle(chat["id"])
        idx = int(body.get("candidate_idx", turn["primary_idx"]))
        if not 0 <= idx < len(turn["candidates"]):
            raise HTTPException(400, "No such alternative")
        text = clip(body["content"], LIMITS["message"] if turn["author"] == "user" else 64000)
        if not text.strip():
            raise HTTPException(400, "A message cannot be empty")
        db.update_candidate(turn["candidates"][idx]["id"], content=text, edited=True)
    db.touch_chat(chat["id"])
    return db.get_turn(turn_id)


@app.post("/api/turns/{turn_id}/rate")
async def turn_rate(turn_id: str, request: Request):
    turn, _, _ = _turn_and_chat(turn_id)
    body = await request.json()
    idx = int(body.get("candidate_idx", turn["primary_idx"]))
    rating = max(-1, min(1, int(body.get("rating", 0))))     # -1 thumbs down, 0 none, 1 thumbs up
    if not 0 <= idx < len(turn["candidates"]):
        raise HTTPException(400, "No such alternative")
    cand = turn["candidates"][idx]
    meta = dict(cand.get("meta") or {})
    reason = str(body.get("reason") or "")
    if rating < 0 and reason in RATING_REASONS:
        meta["rating_reason"] = reason
    else:
        meta.pop("rating_reason", None)
    db.update_candidate(cand["id"], rating=rating, meta=meta)
    return db.get_turn(turn_id)


@app.post("/api/turns/{turn_id}/pin")
async def turn_pin(turn_id: str, request: Request):
    _turn_and_chat(turn_id)
    body = await request.json()
    db.set_pinned(turn_id, bool(body.get("pinned", True)))
    return db.get_turn(turn_id)


@app.delete("/api/turns/{turn_id}")
async def turn_delete(turn_id: str):
    turn, chat, _ = _turn_and_chat(turn_id)
    ensure_idle(chat["id"])
    db.delete_turn(turn_id)
    return chat_bundle(chat["id"])


@app.delete("/api/turns/{turn_id}/candidates/{idx}")
async def candidate_delete(turn_id: str, idx: int):
    turn, chat, _ = _turn_and_chat(turn_id)
    ensure_idle(chat["id"])
    if not 0 <= idx < len(turn["candidates"]):
        raise HTTPException(400, "No such alternative")
    db.delete_candidate(turn["candidates"][idx]["id"])
    return chat_bundle(chat["id"])


@app.post("/api/turns/{turn_id}/rewind")
async def turn_rewind(turn_id: str):
    """Delete every message after this one."""
    turn, chat, _ = _turn_and_chat(turn_id)
    ensure_idle(chat["id"])
    n = db.delete_turns_after(chat["id"], turn["seq"])
    db.touch_chat(chat["id"])
    return {**chat_bundle(chat["id"]), "deleted": n}


@app.post("/api/turns/{turn_id}/branch")
async def turn_branch(turn_id: str):
    """Start a new chat that copies the conversation up to and including this message."""
    turn, chat, _ = _turn_and_chat(turn_id)
    new = db.create_chat(chat["member_ids"], persona_id=chat.get("persona_id"), style=chat.get("style"),
                         kind=chat.get("kind"), title=(chat.get("title") or ""), scenario=chat.get("scenario", ""))
    db.update_chat(new["id"], {"memory": chat.get("memory", ""), "settings": chat.get("settings") or {},
                               "background": chat.get("background", "")})
    for t in db.list_turns(chat["id"]):
        if t["seq"] > turn["seq"]:
            break
        cands = t["candidates"]
        if not cands:
            continue
        p = cands[min(t["primary_idx"], len(cands) - 1)]
        nt = db.add_turn(new["id"], t["author"], p["content"], character_id=t.get("character_id"),
                         reasoning=p.get("reasoning", ""))
        if t.get("pinned"):
            db.set_pinned(nt["id"], True)
    return chat_bundle(new["id"])


# ---------------------------------------------------------------------- backup
@app.get("/api/backup")
async def backup():
    data = db.dump_all()
    media = {}
    for p in MEDIA_DIR.glob("*"):
        if p.is_file() and p.stat().st_size <= MAX_UPLOAD:
            media[p.name] = base64.b64encode(p.read_bytes()).decode("ascii")
    payload = {"format": "charchat-backup", "version": 1, "created_at": time.time(), "db": data, "media": media}
    stamp = time.strftime("%Y%m%d-%H%M%S")
    return Response(json.dumps(payload, ensure_ascii=False), media_type="application/json",
                    headers={"Content-Disposition": f'attachment; filename="charchat-backup-{stamp}.json"'})


@app.post("/api/restore")
async def restore(request: Request, replace: int = 0):
    if ACTIVE:
        raise HTTPException(409, "Wait for replies to finish before restoring a backup.")
    try:
        payload = json.loads(await request.body())
    except ValueError as e:
        raise HTTPException(400, "Not a backup file") from e
    if payload.get("format") != "charchat-backup":
        raise HTTPException(400, "Not a backup file")
    for name, b64 in (payload.get("media") or {}).items():
        if re.fullmatch(r"[A-Za-z0-9_-]+\.(png|jpe?g|gif|webp)", name):
            (MEDIA_DIR / name).write_bytes(base64.b64decode(b64))
    counts = db.restore_all(payload.get("db") or {}, replace=bool(replace))
    return {"ok": True, "restored": counts}


# ---------------------------------------------------------------------- static
def index_html() -> str:
    html = (STATIC_DIR / "index.html").read_text("utf-8")
    stamp = str(int(max(p.stat().st_mtime for p in STATIC_DIR.rglob("*") if p.is_file())))
    return html.replace("{{V}}", stamp).replace("{{APP_NAME}}", APP_NAME)


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/favicon.svg")
async def favicon():
    return FileResponse(STATIC_DIR / "favicon.svg", media_type="image/svg+xml")


@app.get("/{path:path}", response_class=HTMLResponse)
async def spa(path: str, request: Request):
    if path.startswith(("api/", "media/", "static/")):
        raise HTTPException(404)
    key = request.query_params.get("key")
    if key is not None and ACCESS_KEY:
        target = "/" + path
        resp: Response = RedirectResponse(target, status_code=303)
        if secrets.compare_digest(key.strip(), ACCESS_KEY):
            set_cookie(resp, request)
        return resp
    return HTMLResponse(index_html(), headers={"Cache-Control": "no-cache"})
