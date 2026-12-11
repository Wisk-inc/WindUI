"""A tiny fake OpenAI-compatible server for testing the UI without a GPU.

    uvicorn dev.fake_llm:app --port 8001

Streams canned roleplay text token by token. If the prompt ends inside an open
<think> block it first streams some "reasoning" and closes it.
"""

import asyncio
import json
import random
import re

from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse

app = FastAPI()
MODEL = "fake-vulpecula-70b"
LAST_REQUEST: dict = {}
DELAY = float(__import__("os").environ.get("FAKE_DELAY", "0.02"))

LINES = [
    "*{char} tilts their head, considering your words for a long moment.*",
    "\"That's not what I expected you to say,\" {char} admits with a small laugh.",
    "*The lantern light flickers, painting soft shadows across the room.*",
    "\"Tell me more. I want to hear **everything**, from the very beginning.\"",
    "*{char} leans closer, eyes bright with curiosity.*",
    "\"You know, you're more interesting than most visitors I get around here.\"",
]


def last_user_message(prompt: str) -> str:
    parts = re.findall(r"<\|start_header_id\|>user<\|end_header_id\|>\n\n(.*?)<\|eot_id\|>", prompt, re.S)
    return parts[-1].strip() if parts else ""


def speaker(prompt: str) -> str:
    m = re.search(r"You are (.+?)\. You are in an ongoing", prompt)
    return m.group(1) if m else "The character"


def make_reply(prompt: str, max_tokens: int) -> str:
    char = speaker(prompt)
    said = last_user_message(prompt)
    text = []
    if prompt.endswith("<think>\n"):
        text.append(f"The user said \"{said[:60]}\". I should answer as {char}, stay in character "
                    f"and move the scene forward.\n</think>\n\n")
    if said:
        text.append(f"*{char} hears you say \"{said[:80]}\" and smiles.*\n\n")
    random.seed(len(prompt))
    for line in random.sample(LINES, k=4):
        text.append(line.format(char=char) + "\n\n")
    out = "".join(text).strip()
    words = re.findall(r"\S+\s*|\s+", out)
    return "".join(words[: max(4, max_tokens)])


def tokens(text: str):
    yield from re.findall(r"\S+\s*|\s+", text)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/v1/models")
async def models():
    return {"object": "list", "data": [{"id": MODEL, "object": "model", "max_model_len": 32768}]}


async def stream(text: str, chat: bool, delay: float):
    for tok in tokens(text):
        await asyncio.sleep(delay)
        if chat:
            chunk = {"id": "x", "object": "chat.completion.chunk", "choices": [
                {"index": 0, "delta": {"content": tok}, "finish_reason": None}]}
        else:
            chunk = {"id": "x", "object": "text_completion", "choices": [
                {"index": 0, "text": tok, "finish_reason": None}]}
        yield f"data: {json.dumps(chunk)}\n\n"
    end = {"id": "x", "choices": [{"index": 0, "text": "", "delta": {}, "finish_reason": "stop"}],
           "usage": {"prompt_tokens": 100, "completion_tokens": len(list(tokens(text))), "total_tokens": 0}}
    yield f"data: {json.dumps(end)}\n\n"
    yield "data: [DONE]\n\n"


@app.post("/v1/completions")
async def completions(request: Request):
    body = await request.json()
    LAST_REQUEST.clear()
    LAST_REQUEST.update(body)
    text = make_reply(body["prompt"], int(body.get("max_tokens", 200)))
    delay = float(request.headers.get("x-fake-delay", DELAY))
    return StreamingResponse(stream(text, False, delay), media_type="text/event-stream")


@app.post("/v1/chat/completions")
async def chat_completions(request: Request):
    body = await request.json()
    LAST_REQUEST.clear()
    LAST_REQUEST.update(body)
    prompt = "".join(f"<|start_header_id|>{m['role']}<|end_header_id|>\n\n{m['content']}<|eot_id|>"
                     for m in body["messages"])
    text = make_reply(prompt, int(body.get("max_tokens", 200)))
    return StreamingResponse(stream(text, True, DELAY), media_type="text/event-stream")


@app.get("/debug/last")
async def last():
    return LAST_REQUEST
