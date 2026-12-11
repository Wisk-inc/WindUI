"""Tests for the notebook launcher, with fake programs standing in for the GPU, llama.cpp and Hugging Face."""

from __future__ import annotations

import functools
import http.server
import importlib
import io
import json
import os
import socket
import sys
import tarfile
import threading
import time
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

FAKE_SERVER = r'''#!{python}
"""Stands in for llama-server: answers --version/--list-devices/--help, else serves a tiny API."""
import json, os, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
args = sys.argv[1:]
if "--version" in args:
    print("version: 9999 (fake)"); sys.exit(0)
if "--list-devices" in args:
    print("Available devices:\n  CUDA0: Fake GPU (97887 MiB, 97000 MiB free)"); sys.exit(0)
if "--help" in args:
    print("""-ngl, --gpu-layers N   max. number of layers to store in VRAM, either an exact number, 'auto', or 'all'
-fa,  --flash-attn [on|off|auto]
-lm,  --load-mode MODE  model loading mode
-cram, --cache-ram N
--ui, --webui / --no-ui, --no-webui
--reasoning-format FORMAT
--api-key KEY
--api-key-file FNAME"""); sys.exit(0)
json.dump(args, open(os.environ["FAKE_ARGV_FILE"], "w"))
port, ctx, alias = int(args[args.index("--port") + 1]), int(args[args.index("-c") + 1]), args[args.index("--alias") + 1]
class H(BaseHTTPRequestHandler):
    def do_GET(self):
        body = {"status": "ok"} if self.path == "/health" else {
            "object": "list", "data": [{"id": alias, "owned_by": "llamacpp", "meta": {"n_ctx": ctx}}]}
        data = json.dumps(body).encode()
        self.send_response(200); self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data))); self.end_headers(); self.wfile.write(data)
    def log_message(self, *a): pass
HTTPServer(("127.0.0.1", port), H).serve_forever()
'''

FAKE_NVIDIA_SMI = """#!/bin/sh
echo "NVIDIA RTX PRO 6000 Blackwell Server Edition, 97887, 0, 580.178.04"
"""


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def L(tmp_path, monkeypatch):
    monkeypatch.setenv("FOXFIRE_RUNTIME_DIR", str(tmp_path / "runtime"))
    monkeypatch.setenv("FOXFIRE_MODELS_DIR", str(tmp_path / "models"))
    monkeypatch.setenv("FOXFIRE_DEV", "1")
    monkeypatch.setenv("FOXFIRE_APP_PORT", str(free_port()))
    monkeypatch.setenv("FOXFIRE_MODEL_PORT", str(free_port()))
    monkeypatch.setenv("FAKE_DELAY", "0.001")
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")   # no tokenizer download from the test app
    monkeypatch.chdir(tmp_path)
    import charchat.launcher as launcher

    launcher = importlib.reload(launcher)
    yield launcher
    launcher.stop_all()


def wait_job(L, timeout=60.0) -> dict:
    deadline = time.time() + timeout
    while L.current_job().running and time.time() < deadline:
        time.sleep(0.2)
    return L.current_job().snapshot()


def test_fake_engine_end_to_end(L, tmp_path):
    app = L.ensure_app(tmp_path / "data")
    assert httpx.get(app.url + "/api/auth", trust_env=False).json()["required"] is True
    job = L.start_model("fake", 16384)
    snap = wait_job(L)
    assert snap["state"] == "done", snap
    assert [s["status"] for s in snap["steps"]] == ["done"] * 4
    status = httpx.get(app.url + "/api/status", headers={"x-access-token": app.key}, trust_env=False).json()
    assert status["ready"] is True and status["backend"] == "vllm" and status["model"] == "fake-vulpecula-70b"
    # same settings again: reconnects instead of restarting
    assert L.start_model("fake", 16384) is not job and L.current_job().snapshot()["steps"][3]["detail"] == "Already running"
    rep = L.status_report()
    assert rep["app"]["ok"] and rep["model"]["ready"]
    html = L.render_status(rep) + L.render_job(snap)
    assert "Model server" in html and "Load the model onto the GPU" in html
    # the app comes back after a restart, with the same key and data
    again = L.restart_app()
    assert again.key == app.key and again.data_dir == app.data_dir
    L.stop_model()
    assert not L.status_report()["model"]["running"]


def test_ensure_app_reuses_running_server(L, tmp_path):
    first = L.ensure_app(tmp_path / "data")
    pid = L.read_service("app")["pid"]
    second = L.ensure_app(tmp_path / "data")
    assert L.read_service("app")["pid"] == pid and second.key == first.key


def make_release(folder: Path, tag: str) -> tuple[Path, Path]:
    folder.mkdir(parents=True, exist_ok=True)

    def add(tar: tarfile.TarFile, name: str, data: bytes, mode: int = 0o644) -> None:
        info = tarfile.TarInfo(name)
        info.size, info.mode = len(data), mode
        tar.addfile(info, io.BytesIO(data))

    main = folder / f"llama-{tag}-bin-ubuntu-cuda-12.8-x64.tar.gz"
    with tarfile.open(main, "w:gz") as tar:
        add(tar, f"llama-{tag}/llama-server", FAKE_SERVER.replace("{python}", sys.executable).encode(), 0o755)
        add(tar, f"llama-{tag}/libggml-cuda.so", b"not really a library")
    runtime = folder / f"cudart-llama-{tag}-bin-ubuntu-cuda-12.8-x64.tar.gz"
    with tarfile.open(runtime, "w:gz") as tar:
        add(tar, f"cudart-llama-{tag}-bin-ubuntu-cuda-12.8-x64/libcudart.so.12", b"fake")
    return main, runtime


def serve_folder(folder: Path) -> str:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(folder))
    handler.log_message = lambda *a: None
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_address[1]}"


def test_llamacpp_install_and_start(L, tmp_path, monkeypatch):
    bin_dir = tmp_path / "fakebin"
    bin_dir.mkdir()
    smi = bin_dir / "nvidia-smi"
    smi.write_text(FAKE_NVIDIA_SMI)
    smi.chmod(0o755)
    monkeypatch.setenv("PATH", f"{bin_dir}{os.pathsep}{os.environ['PATH']}")
    main, runtime = make_release(tmp_path / "release", "b9999")
    base = serve_folder(tmp_path / "release")
    monkeypatch.setenv("FOXFIRE_LLAMACPP_URL", f"{base}/{main.name}")
    monkeypatch.setenv("FOXFIRE_LLAMACPP_CUDART_URL", f"{base}/{runtime.name}")
    monkeypatch.setenv("FOXFIRE_LLAMACPP_TAG", "b9999")
    argv_file = tmp_path / "argv.json"
    monkeypatch.setenv("FAKE_ARGV_FILE", str(argv_file))

    def fake_download(self):  # Hugging Face is not reachable from the tests
        self.model_dir = tmp_path / "models" / "llamacpp"
        (self.model_dir / "sub").mkdir(parents=True, exist_ok=True)
        (self.model_dir / "sub" / "m-Q8_0-00001-of-00002.gguf").write_bytes(b"GGUF")
        (self.model_dir / "sub" / "m-Q8_0-00002-of-00002.gguf").write_bytes(b"GGUF")
        return "fake weights"

    monkeypatch.setattr(L.ModelJob, "_download", fake_download)
    L.start_model("llamacpp", 65536)
    snap = wait_job(L)
    assert snap["state"] == "done", snap
    assert "RTX PRO 6000" in snap["steps"][0]["detail"]
    assert snap["steps"][1]["detail"] == "llama.cpp b9999 (CUDA custom)"
    argv = json.loads(argv_file.read_text())
    assert argv[argv.index("-m") + 1].endswith("m-Q8_0-00001-of-00002.gguf")
    for pair in (("-ngl", "all"), ("-c", "65536"), ("-fa", "on"), ("--load-mode", "none"), ("-ctk", "q8_0"),
                 ("--reasoning-format", "none"), ("--alias", "Vulpecula-r1 70B Q8_0")):
        assert argv[argv.index(pair[0]) + 1] == pair[1], pair
    assert "--no-ui" in argv and "--api-key" not in argv and "--api-key-file" in argv
    installed = Path(json.loads((L.RUNTIME_DIR / "llama.cpp" / "ready.json").read_text())["bin_dir"])
    assert (installed / "libcudart.so.12").is_file()      # the CUDA runtime sits next to the binary
    # a second start with other settings reuses the installed build
    L.start_model("llamacpp", 32768)
    snap = wait_job(L)
    assert snap["state"] == "done" and "already installed" in snap["steps"][1]["detail"]
    assert "-ctk" not in json.loads(argv_file.read_text())


def test_missing_gpu_is_explained(L, monkeypatch):
    monkeypatch.setattr(L, "gpu_info", lambda: [])
    L.start_model("llamacpp", 32768)
    snap = wait_job(L)
    assert snap["state"] == "failed" and "No NVIDIA GPU" in snap["error"] and "RTX Pro 6000" in snap["hint"]
    assert snap["steps"][0]["status"] == "failed" and snap["steps"][1]["status"] == "pending"


SLOW_DOWNLOAD = r"""
import json, os, sys, time
args = json.loads(sys.argv[1])
d = args["local_dir"]
for name in args["allow_patterns"]:
    part = os.path.join(d, ".cache", "huggingface", "download", name + ".x.incomplete")
    os.makedirs(os.path.dirname(part), exist_ok=True)
    with open(part, "wb") as f:
        for _ in range(4):
            f.write(b"x" * 250_000); f.flush(); time.sleep(0.3)
    final = os.path.join(d, name)
    os.makedirs(os.path.dirname(final), exist_ok=True)
    os.replace(part, final)
"""


def test_download_progress_and_resume(L, tmp_path, monkeypatch):
    siblings = [SimpleNamespace(rfilename="Q8/m-Q8_0-00001-of-00002.gguf", size=1_000_000),
                SimpleNamespace(rfilename="Q8/m-Q8_0-00002-of-00002.gguf", size=1_000_000),
                SimpleNamespace(rfilename="m-Q4_K_M.gguf", size=5), SimpleNamespace(rfilename="README.md", size=5)]
    import huggingface_hub

    monkeypatch.setattr(huggingface_hub.HfApi, "model_info",
                        lambda self, repo, files_metadata=False: SimpleNamespace(siblings=siblings, sha="abc"))
    monkeypatch.setattr(L, "DOWNLOAD_SCRIPT", SLOW_DOWNLOAD)
    job = L.ModelJob("llamacpp", 32768)
    seen: list[float] = []
    real_set = job._set

    def spy(key, **fields):
        if key == "weights" and fields.get("progress") is not None:
            seen.append(fields["progress"])
        real_set(key, **fields)

    job._set = spy
    detail = job._download()
    assert [f for f, _ in job.files] == ["Q8/m-Q8_0-00001-of-00002.gguf", "Q8/m-Q8_0-00002-of-00002.gguf"]
    assert job.model_dir == tmp_path / "models" / "llamacpp" and detail.startswith("2 MB in ")
    assert any(0 < x < 1 for x in seen) and seen == sorted(seen)   # partial progress, never going back
    assert job._download().endswith("(already downloaded)")


def test_not_enough_disk(L, monkeypatch):
    monkeypatch.setattr(L, "_free_bytes", lambda path: 10 * L.GB)
    job = L.ModelJob("llamacpp", 32768)
    job.files = [("a.gguf", 75 * L.GB)]
    with pytest.raises(L.JobError, match="Not enough disk space"):
        job._choose_models_dir(75 * L.GB)


def test_render_escapes_text(L):
    job = L.ModelJob("fake", 32768)
    job._set("machine", status="failed", detail="<script>x</script>")
    job.state, job.error = "failed", "bad <b>thing</b>"
    out = L.render_job(job.snapshot())
    assert "<script>" not in out and "&lt;script&gt;" in out and "bad &lt;b&gt;" in out
    assert "press <b>Start</b>" in L.render_job(None)


def test_log_tail_hides_secrets(L):
    key = L.llm_key()
    L.LOG_DIR.mkdir(parents=True, exist_ok=True)
    (L.LOG_DIR / "model.log").write_text(f"starting with api_key={key}\nloading 10%\rloading 50%\rloading 90%\n")
    tail = L.log_tail("model")
    assert key not in tail and "•••" in tail and tail.endswith("loading 90%")


@pytest.mark.parametrize("entry,expected", [
    ({"id": "x", "owned_by": "llamacpp", "meta": {"n_ctx": 32768}}, ("llamacpp", 32768)),
    ({"id": "x", "owned_by": "vllm", "max_model_len": 65536}, ("vllm", 65536)),
    ({"id": "x", "owned_by": "someone"}, ("openai-compatible", None)),
])
def test_backend_detection(entry, expected):
    import asyncio

    from charchat.llm import LLMClient

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"data": [entry]})

    async def run():
        client = LLMClient("http://model/v1")
        client.http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        await client.models()
        await client.http.aclose()
        return client.backend, client.max_model_len

    assert asyncio.run(run()) == expected
