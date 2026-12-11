"""End-to-end API tests: real uvicorn servers for the app and a fake model.

Run:  pytest -q tests
"""

import base64
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]


def free_port() -> int:
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def wait_http(url: str, timeout: float = 20) -> None:
    t = time.time()
    while time.time() - t < timeout:
        try:
            httpx.get(url, timeout=1)
            return
        except httpx.HTTPError:
            time.sleep(0.2)
    raise RuntimeError(f"{url} did not come up")


@pytest.fixture(scope="module")
def servers(tmp_path_factory):
    data = tmp_path_factory.mktemp("data")
    llm_port, app_port = free_port(), free_port()
    env = {**os.environ, "PYTHONPATH": str(ROOT)}
    fake = subprocess.Popen([sys.executable, "-m", "uvicorn", "dev.fake_llm:app", "--port", str(llm_port),
                             "--log-level", "warning"], cwd=ROOT, env=env)
    app_env = {**env, "LLM_BASE_URL": f"http://127.0.0.1:{llm_port}/v1", "CHAT_DATA_DIR": str(data),
               "APP_ACCESS_KEY": "secret-key", "MODEL_LABEL": "Fake 70B"}
    app = subprocess.Popen([sys.executable, "-m", "uvicorn", "charchat.server:app", "--port", str(app_port),
                            "--log-level", "warning"], cwd=ROOT, env=app_env)
    try:
        wait_http(f"http://127.0.0.1:{llm_port}/v1/models")
        wait_http(f"http://127.0.0.1:{app_port}/api/auth")
        yield {"app": f"http://127.0.0.1:{app_port}", "llm": f"http://127.0.0.1:{llm_port}"}
    finally:
        for p in (app, fake):
            p.terminate()
            p.wait(5)


@pytest.fixture(scope="module")
def client(servers):
    c = httpx.Client(base_url=servers["app"], timeout=30)
    r = c.post("/api/auth", json={"key": "secret-key"})
    assert r.status_code == 200
    yield c
    c.close()


def events(client: httpx.Client, method: str, path: str, body=None) -> list[tuple[str, dict]]:
    out = []
    with client.stream(method, path, json=body) as r:
        assert r.status_code == 200, r.read()
        ev = None
        for line in r.iter_lines():
            if line.startswith("event:"):
                ev = line[6:].strip()
            elif line.startswith("data:"):
                out.append((ev, json.loads(line[5:].strip())))
    return out


def test_auth_required(servers):
    r = httpx.get(servers["app"] + "/api/characters")
    assert r.status_code == 401
    r = httpx.get(servers["app"] + "/?key=secret-key", follow_redirects=False)
    assert r.status_code == 303 and "cc_session" in r.headers.get("set-cookie", "")
    r = httpx.post(servers["app"] + "/api/auth", json={"key": "wrong"})
    assert r.status_code == 401


def test_bootstrap_and_seed(client):
    b = client.get("/api/bootstrap").json()
    assert b["status"]["ready"] is True
    assert len(b["characters"]) >= 10
    assert "balanced" in b["styles"]


def test_chat_flow(client, servers):
    bundle = client.post("/api/chats", json={"character_id": "c_mira_kitsune"}).json()
    chat_id = bundle["chat"]["id"]
    assert len(bundle["turns"]) == 1 and bundle["turns"][0]["author"] == "char"

    evs = events(client, "POST", f"/api/chats/{chat_id}/messages", {"text": "Hello Mira!"})
    kinds = [e for e, _ in evs]
    assert kinds[0] == "start" and kinds[-1] == "done" and "delta" in kinds
    done = evs[-1][1]
    reply = done["candidate"]["content"]
    streamed = "".join(d.get("content", "") for e, d in evs if e == "delta")
    assert reply == streamed.rstrip() and "Hello Mira!" in reply
    turn_id = done["turn"]["id"]

    # prompt sent to the model uses the Llama-3 template without a BOS token
    last = httpx.get(servers["llm"] + "/debug/last").json()
    assert last["prompt"].startswith("<|start_header_id|>system<|end_header_id|>")
    assert last["prompt"].endswith("<|start_header_id|>assistant<|end_header_id|>\n\n")
    assert last["min_p"] == 0.05 and last["repetition_penalty"] == 1.0

    # swipe: generate an alternative
    evs = events(client, "POST", f"/api/turns/{turn_id}/regenerate")
    turn = evs[-1][1]["turn"]
    assert len(turn["candidates"]) == 2 and turn["primary_idx"] == 1
    # swipe back
    turn = client.patch(f"/api/turns/{turn_id}", json={"primary_idx": 0}).json()
    assert turn["primary_idx"] == 0
    # rate, pin, edit
    turn = client.post(f"/api/turns/{turn_id}/rate", json={"rating": 1}).json()
    assert turn["candidates"][0]["rating"] == 1
    turn = client.post(f"/api/turns/{turn_id}/rate", json={"rating": -1, "reason": "Repetitive"}).json()
    assert turn["candidates"][0]["rating"] == -1
    assert turn["candidates"][0]["meta"]["rating_reason"] == "Repetitive"
    turn = client.post(f"/api/turns/{turn_id}/rate", json={"rating": 0}).json()
    assert turn["candidates"][0]["rating"] == 0 and "rating_reason" not in turn["candidates"][0]["meta"]
    turn = client.post(f"/api/turns/{turn_id}/pin", json={"pinned": True}).json()
    assert turn["pinned"] is True
    turn = client.patch(f"/api/turns/{turn_id}", json={"content": "*edited* Hi."}).json()
    assert turn["candidates"][0]["content"] == "*edited* Hi." and turn["candidates"][0]["edited"]

    # continue appends to the shown message
    evs = events(client, "POST", f"/api/turns/{turn_id}/continue")
    cont = evs[-1][1]["candidate"]["content"]
    assert cont.startswith("*edited* Hi.") and len(cont) > len("*edited* Hi.")

    # impersonate returns text but saves nothing
    n_turns = len(client.get(f"/api/chats/{chat_id}").json()["turns"])
    evs = events(client, "POST", f"/api/chats/{chat_id}/impersonate")
    assert evs[-1][0] == "done" and evs[-1][1]["content"]
    assert len(client.get(f"/api/chats/{chat_id}").json()["turns"]) == n_turns

    # rewind to the greeting deletes everything after it
    first = client.get(f"/api/chats/{chat_id}").json()["turns"][0]
    b = client.post(f"/api/turns/{first['id']}/rewind").json()
    assert len(b["turns"]) == 1 and b["deleted"] == 2

    # chat list shows the chat with a preview
    chats = client.get("/api/chats").json()
    assert any(c["id"] == chat_id for c in chats)


def test_reasoning_split(client):
    client.patch("/api/settings", json={"gen": {"reasoning": "on"}})
    try:
        chat_id = client.post("/api/chats", json={"character_id": "c_echo_ai"}).json()["chat"]["id"]
        evs = events(client, "POST", f"/api/chats/{chat_id}/messages", {"text": "What is 2+2?"})
        done = evs[-1][1]
        assert "I should answer as Echo" in done["candidate"]["reasoning"]
        assert "</think>" not in done["candidate"]["content"]
        assert done["candidate"]["content"].startswith("*Echo hears you")
    finally:
        client.patch("/api/settings", json={"gen": {"reasoning": "off"}})


def test_group_chat(client):
    b = client.post("/api/chats", json={"character_ids": ["c_mira_kitsune", "c_kai_rival"]}).json()
    chat_id = b["chat"]["id"]
    assert b["chat"]["kind"] == "group" and len(b["characters"]) == 2
    evs = events(client, "POST", f"/api/chats/{chat_id}/messages", {"text": "Kai, what do you think?"})
    assert evs[-1][1]["turn"]["character_id"] == "c_kai_rival"
    evs = events(client, "POST", f"/api/chats/{chat_id}/messages", {"text": "", "speaker_id": "c_mira_kitsune"})
    assert evs[-1][1]["turn"]["character_id"] == "c_mira_kitsune"


def test_characters_personas_cards(client):
    ch = client.post("/api/characters", json={"name": "Test Bot", "tagline": "t", "greeting": "Hi {{user}}!",
                                              "definition": "{{char}} is a test.", "tags": ["Helpers"]}).json()
    assert ch["name"] == "Test Bot" and ch["creator"]
    ch = client.patch(f"/api/characters/{ch['id']}", json={"description": "desc", "visibility": "public"}).json()
    assert ch["visibility"] == "public"
    assert client.post("/api/characters", json={"name": ""}).status_code == 400

    card = client.get(f"/api/characters/{ch['id']}/export").json()
    assert card["spec"] == "chara_card_v2" and card["data"]["first_mes"] == "Hi {{user}}!"
    imported = client.post("/api/characters/import", content=json.dumps(card)).json()
    assert imported["greeting"] == "Hi {{user}}!" and imported["definition"] == "{{char}} is a test."

    tavern = {"spec": "chara_card_v2", "data": {"name": "Tav", "description": "Tav is a bard. Loves songs.",
              "personality": "cheerful", "scenario": "a tavern", "first_mes": "Hello!", "mes_example": "<START>\n{{char}}: la la",
              "alternate_greetings": ["Yo!"], "tags": ["Fantasy"]}}
    png = make_png_card(tavern)
    t = client.post("/api/characters/import", content=png).json()
    assert t["name"] == "Tav" and t["alt_greetings"] == ["Yo!"] and t["avatar"].startswith("/media/")
    assert "Personality: cheerful" in t["definition"]
    chat = client.post("/api/chats", json={"character_id": t["id"]}).json()
    assert len(chat["turns"][0]["candidates"]) == 2  # greeting + alternate greeting are swipeable
    assert client.get(t["avatar"]).status_code == 200

    p = client.post("/api/personas", json={"name": "Alex", "description": "A traveler.", "is_default": True}).json()
    assert p["is_default"]
    chat = client.post("/api/chats", json={"character_id": "c_juniper_cafe"}).json()
    assert chat["chat"]["persona_id"] == p["id"] and chat["persona"]["name"] == "Alex"
    client.delete(f"/api/personas/{p['id']}")
    assert client.delete(f"/api/characters/{ch['id']}").json()["ok"]


def test_upload_validation_and_backup(client):
    assert client.post("/api/upload", content=b"not an image").status_code == 400
    url = client.post("/api/upload", content=tiny_png()).json()["url"]
    assert client.get(url).status_code == 200
    backup = client.get("/api/backup").json()
    assert backup["format"] == "charchat-backup" and backup["db"]["characters"]
    r = client.post("/api/restore", content=json.dumps(backup)).json()
    assert r["ok"] and r["restored"]["characters"] >= 10


def tiny_png() -> bytes:
    import struct
    import zlib

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(b"\x00\xff\x00\x00")) + chunk(b"IEND", b"")


def make_png_card(card: dict) -> bytes:
    from charchat.cards import png_set_text
    return png_set_text(tiny_png(), "chara", base64.b64encode(json.dumps(card).encode()).decode())


def test_memory_context(client):
    chat = client.post("/api/chats", json={"character_id": "c_professor_quill"}).json()["chat"]
    client.patch(f"/api/chats/{chat['id']}", json={"memory": "My sister is named Lea."})
    events(client, "POST", f"/api/chats/{chat['id']}/messages", {"text": "Hello there"})
    ctx = client.get(f"/api/chats/{chat['id']}/context").json()
    parts = ctx["parts"]
    assert set(parts) == {"setup", "notes", "pinned", "messages"}
    assert parts["setup"] > 0 and parts["notes"] > 0 and parts["messages"] > 0 and parts["pinned"] == 0
    assert ctx["context_size"] > sum(parts.values()) and ctx["reserved"] > 0 and ctx["dropped"] == 0


def test_limits(client):
    ch = client.post("/api/characters", json={"name": "N" * 40, "tagline": "t" * 80, "description": "d" * 900}).json()
    assert len(ch["name"]) == 20 and len(ch["tagline"]) == 50 and len(ch["description"]) == 500
    limits = client.get("/api/bootstrap").json()["limits"]
    assert limits["name"] == 20 and limits["persona_description"] == 2250


def test_websocket_transport(client, servers):
    """Behind a tunnel the client starts with X-Stream: ws and follows over a WebSocket."""
    from websockets.sync.client import connect

    chat = client.post("/api/chats", json={"character_id": "c_professor_quill"}).json()["chat"]
    r = client.post(f"/api/chats/{chat['id']}/messages", json={"text": "Tell me a fact"}, headers={"X-Stream": "ws"})
    assert r.headers["content-type"].startswith("application/json")
    start = r.json()
    gid = start["generation"]["id"]
    url = servers["app"].replace("http://", "ws://") + f"/api/generations/{gid}/ws"
    seen = []
    with connect(url, additional_headers={"x-access-token": "secret-key"}) as ws:
        while True:
            msg = json.loads(ws.recv(timeout=30))
            seen.append(msg["event"])
            if msg["event"] in ("done", "error"):
                break
    assert seen[0] == "start" and seen[-1] == "done"
    final = client.get(f"/api/chats/{chat['id']}").json()["turns"][-1]
    assert final["candidates"][0]["content"]
    # a finished generation still replays its final event
    with connect(url, additional_headers={"x-access-token": "secret-key"}) as ws:
        events_ = [json.loads(ws.recv(timeout=10))["event"] for _ in range(2)]
    assert events_ == ["start", "done"]
    # without the key the socket is refused
    with pytest.raises(Exception):
        with connect(url) as ws:
            ws.recv(timeout=5)


def test_resume_finished_sse(client):
    chat = client.post("/api/chats", json={"character_id": "c_professor_quill"}).json()["chat"]
    evs = events(client, "POST", f"/api/chats/{chat['id']}/messages", {"text": "Hi"})
    gid = evs[0][1]["generation"]["id"]
    again = events(client, "GET", f"/api/generations/{gid}/events")
    assert [e for e, _ in again] == ["start", "done"]
