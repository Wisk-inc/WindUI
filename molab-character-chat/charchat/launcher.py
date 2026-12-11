"""Run the model server, the chat app and an optional public link from a notebook.

Every server is a detached process, so it keeps running when a cell runs again. Its PID file,
settings and log live in RUNTIME_DIR; a later run reconnects to it instead of starting a second
copy. Long work (installing, downloading, loading) happens in a background thread, so the notebook
stays responsive and the chat app can be used while the model loads.

Nothing here imports marimo: the notebook shows the HTML that render_job() and render_status() return.
"""

from __future__ import annotations

import hashlib
import html
import json
import os
import platform
import re
import secrets
import shutil
import signal
import socket
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import zipfile
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from collections.abc import Callable

import httpx

PACKAGE_DIR = Path(__file__).resolve().parent
APP_ROOT = PACKAGE_DIR.parent                     # the folder that holds the charchat package
RUNTIME_DIR = Path(os.environ.get("FOXFIRE_RUNTIME_DIR") or Path(tempfile.gettempdir()) / "foxfire-runtime")
LOG_DIR = RUNTIME_DIR / "logs"
LOCAL = "127.0.0.1"
APP_PORT = int(os.environ.get("FOXFIRE_APP_PORT") or 17860)
MODEL_PORT = int(os.environ.get("FOXFIRE_MODEL_PORT") or 18080)
GB = 1000 ** 3
GiB = 1024 ** 3
VLLM_VERSION = os.environ.get("FOXFIRE_VLLM_VERSION", "0.35.0")
LLAMACPP_CUDA_LABELS = ("12.8", "12.9", "13.5")   # preferred build first: 12.x runs on every recent driver
CLOUDFLARED_URL = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
TOKENIZER_SOURCES = ("Sao10K/Llama-3.3-70B-Vulpecula-r1", "sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic")
KV_GIB_PER_1K = 0.3125                           # Llama 3.3 70B, f16 cache: 320 KiB per token


@dataclass(frozen=True)
class Engine:
    key: str
    title: str
    repo: str
    files: str          # regular expression for the repository files to download
    alias: str          # model name the server reports (the app shows it)
    weights_gib: float  # GPU memory the weights take


ENGINES: dict[str, Engine] = {
    "llamacpp": Engine("llamacpp", "llama.cpp · Q8_0 GGUF", "bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF",
                       r"(^|/)[^/]*-Q8_0(-\d{5}-of-\d{5})?\.gguf$", "Vulpecula-r1 70B Q8_0", 69.8),
    "vllm": Engine("vllm", "vLLM · FP8 dynamic", "sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic",
                   r"^[^/]+\.(json|safetensors|jinja)$", "Vulpecula-r1 70B FP8", 67.7),
}
if os.environ.get("FOXFIRE_DEV"):  # a canned-reply server for testing the notebook without a GPU
    ENGINES["fake"] = Engine("fake", "Test server (no GPU)", "", "", "fake-vulpecula-70b", 0)

_children: dict[int, subprocess.Popen] = {}       # processes this kernel started (so they can be reaped)
_hidden: set[str] = set()                          # secrets to blank out of logs shown in the notebook
_job: ModelJob | None = None


class Cancelled(Exception):
    pass


class JobError(Exception):
    def __init__(self, message: str, hint: str = ""):
        super().__init__(message)
        self.hint = hint


# ----------------------------------------------------------------------- processes
def _pidfile(name: str) -> Path:
    return RUNTIME_DIR / f"{name}.json"


def _alive(pid: int) -> bool:
    if pid <= 0:
        return False
    proc = _children.get(pid)
    if proc is not None:
        return proc.poll() is None
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    try:  # a zombie still answers kill(0)
        return Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()[0] != "Z"
    except (OSError, IndexError):
        return True


def read_service(name: str) -> dict | None:
    """The saved state of a service, with "alive" telling whether its process still runs."""
    try:
        info = json.loads(_pidfile(name).read_text())
    except (OSError, ValueError):
        return None
    info["alive"] = _alive(int(info.get("pid") or 0))
    return info


def _update_service(name: str, **fields: Any) -> None:
    info = read_service(name)
    if info:
        info.pop("alive", None)
        info.update(fields)
        _pidfile(name).write_text(json.dumps(info))


def _redact(argv: list[str]) -> str:
    out, hide = [], False
    for a in argv:
        out.append("•••" if hide else a)
        hide = a in ("--api-key", "--hf-token")
    return " ".join(out)


def spawn(name: str, argv: list[Any], *, env: dict | None = None, cwd: Path | None = None,
          meta: dict | None = None) -> dict:
    """Start a detached process that logs to LOG_DIR/<name>.log and remember it under `name`."""
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    argv = [str(a) for a in argv]
    log_path = LOG_DIR / f"{name}.log"
    with open(log_path, "ab") as log:
        log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M:%S')}  {_redact(argv)}\n".encode())
        log.flush()
        proc = subprocess.Popen(argv, stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                                cwd=str(cwd) if cwd else None, env=env, start_new_session=True)
    _children[proc.pid] = proc
    info = {**(meta or {}), "pid": proc.pid, "started": time.time(), "log": str(log_path)}
    _pidfile(name).write_text(json.dumps(info))
    return {**info, "alive": True}


def exit_code(name: str) -> int | None:
    info = read_service(name)
    proc = _children.get(int(info.get("pid") or 0)) if info else None
    return proc.poll() if proc else None


def stop_service(name: str, timeout: float = 20.0) -> bool:
    """Stop a service and everything it started (its process group). True if it was running."""
    info = read_service(name)
    if not info:
        return False
    pid, was_alive = int(info.get("pid") or 0), info["alive"]
    if was_alive:
        for sig, wait in ((signal.SIGTERM, timeout), (signal.SIGKILL, 5.0)):
            try:
                os.killpg(pid, sig)
            except ProcessLookupError:
                break
            except PermissionError:
                os.kill(pid, sig)
            deadline = time.time() + wait
            while time.time() < deadline and _alive(pid):
                time.sleep(0.2)
            if not _alive(pid):
                break
    proc = _children.pop(pid, None)
    if proc is not None:
        try:
            proc.wait(timeout=1)
        except subprocess.TimeoutExpired:
            pass
    _pidfile(name).unlink(missing_ok=True)
    return was_alive


def log_tail(name: str, lines: int = 40) -> str:
    """The end of a service's log, with secrets blanked out."""
    path = LOG_DIR / f"{name}.log"
    try:
        with open(path, "rb") as f:
            f.seek(0, os.SEEK_END)
            f.seek(max(0, f.tell() - 96 * 1024))
            text = f.read().decode("utf-8", "replace")
    except OSError:
        return ""
    rows = [r.rsplit("\r", 1)[-1] for r in text.split("\n")]   # keep the last state of progress bars
    text = "\n".join(r for r in rows if r.strip())
    for s in _hidden:
        text = text.replace(s, "•••")
    return "\n".join(text.splitlines()[-lines:])


# ---------------------------------------------------------------------------- http
def _http_status(url: str, *, headers: dict | None = None, timeout: float = 2.0) -> int | None:
    try:
        with httpx.Client(trust_env=False, timeout=timeout) as c:
            return c.get(url, headers=headers).status_code
    except httpx.HTTPError:
        return None


def _web(timeout: float = 60.0) -> httpx.Client:
    return httpx.Client(follow_redirects=True, timeout=httpx.Timeout(timeout, connect=20.0),
                        headers={"User-Agent": "foxfire-notebook"})


def _fetch(url: str, dest: Path, *, on_progress: Callable[[int, int], None] | None = None,
           cancel: threading.Event | None = None, attempts: int = 3) -> Path:
    """Download url to dest (through a .part file), retrying on network errors."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(dest.name + ".part")
    for attempt in range(1, attempts + 1):
        try:
            with _web() as c, c.stream("GET", url) as r:
                r.raise_for_status()
                total, done = int(r.headers.get("content-length") or 0), 0
                with open(part, "wb") as f:
                    for chunk in r.iter_bytes(1 << 20):
                        if cancel is not None and cancel.is_set():
                            raise Cancelled()
                        f.write(chunk)
                        done += len(chunk)
                        if on_progress:
                            on_progress(done, total)
            part.replace(dest)
            return dest
        except Cancelled:
            part.unlink(missing_ok=True)
            raise
        except httpx.HTTPStatusError as e:
            part.unlink(missing_ok=True)
            if e.response.status_code in (401, 403, 404) or attempt == attempts:
                raise JobError(f"Could not download {url} (HTTP {e.response.status_code}).") from e
        except (httpx.HTTPError, OSError) as e:
            part.unlink(missing_ok=True)
            if attempt == attempts:
                raise JobError(f"Could not download {url}: {e}") from e
        time.sleep(3 * attempt)
    raise JobError(f"Could not download {url}")


def _wait_http(url: str, service: str, *, timeout: float, headers: dict | None = None) -> None:
    deadline = time.time() + timeout
    while _http_status(url, headers=headers) != 200:
        info = read_service(service)
        if not info or not info["alive"]:
            raise RuntimeError(f"The {service} server stopped while starting:\n{log_tail(service, 30)}")
        if time.time() > deadline:
            raise TimeoutError(f"The {service} server did not answer within {timeout:.0f} s:\n{log_tail(service, 30)}")
        time.sleep(0.5)


def _port_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex((LOCAL, port)) != 0


# ---------------------------------------------------------------------- machine
def gpu_info() -> list[dict]:
    """GPUs as nvidia-smi reports them (memory in MiB). Empty if there is no NVIDIA GPU."""
    exe = shutil.which("nvidia-smi")
    if not exe:
        return []
    try:
        out = subprocess.run([exe, "--query-gpu=name,memory.total,memory.used,driver_version",
                              "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=30).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    gpus = []
    for line in out.strip().splitlines():
        parts = [p.strip() for p in line.split(",")]
        if len(parts) == 4:
            try:
                gpus.append({"name": parts[0], "total_mib": int(float(parts[1])), "used_mib": int(float(parts[2])),
                             "driver": parts[3]})
            except ValueError:
                continue
    return gpus


def memory_limit_gib() -> float | None:
    """RAM available to this container (cgroup limit, else physical memory)."""
    for path in ("/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory/memory.limit_in_bytes"):
        try:
            v = Path(path).read_text().strip()
            if v.isdigit() and int(v) < 1 << 60:
                return int(v) / GiB
        except OSError:
            pass
    try:
        return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / GiB
    except (ValueError, OSError, AttributeError):
        return None


def _fs_type(path: Path) -> str:
    best, kind = "", ""
    try:
        for line in Path("/proc/mounts").read_text().splitlines():
            parts = line.split()
            if len(parts) >= 3 and str(path).startswith(parts[1].rstrip("/") + "/") and len(parts[1]) > len(best):
                best, kind = parts[1], parts[2]
    except OSError:
        pass
    return kind


def _free_bytes(path: Path) -> int:
    p = path
    while not p.exists() and p != p.parent:
        p = p.parent
    try:
        return shutil.disk_usage(p).free
    except OSError:
        return 0


def models_dir_candidates() -> list[Path]:
    env = os.environ.get("FOXFIRE_MODELS_DIR")
    dirs = [Path(env)] if env else []
    dirs += [Path(tempfile.gettempdir()) / "foxfire-models", Path.home() / "foxfire-models",
             Path.cwd() / "foxfire-models"]
    out: list[Path] = []
    for d in dirs:
        if d not in out and _fs_type(d) not in ("tmpfs", "ramfs"):   # never fill RAM with 75 GB
            out.append(d)
    return out


def disk_table() -> list[tuple[str, int]]:
    return [(str(d), _free_bytes(d)) for d in models_dir_candidates()]


# ------------------------------------------------------------------- small utils
def _secret(path: Path) -> str:
    try:
        value = path.read_text().strip()
    except OSError:
        value = ""
    if not value:
        value = secrets.token_urlsafe(12)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value)
        try:
            path.chmod(0o600)
        except OSError:
            pass
    _hidden.add(value)
    return value


def llm_key() -> str:
    return _secret(RUNTIME_DIR / "llm_key")


def fmt_bytes(n: float) -> str:
    return f"{n / GB:.1f} GB" if n >= 0.95 * GB else f"{n / 1e6:.0f} MB"


def fmt_time(s: float) -> str:
    s = max(0, int(s))
    return f"{s // 3600} h {s % 3600 // 60:02d} min" if s >= 3600 else f"{s // 60} min {s % 60:02d} s" if s >= 60 else f"{s} s"


class _Rate:
    """Bytes per second over the last ~20 seconds."""

    def __init__(self) -> None:
        self.points: deque[tuple[float, int]] = deque()

    def add(self, done: int) -> float:
        now = time.monotonic()
        self.points.append((now, done))
        while len(self.points) > 2 and now - self.points[0][0] > 20:
            self.points.popleft()
        (t0, b0), (t1, b1) = self.points[0], self.points[-1]
        return (b1 - b0) / (t1 - t0) if t1 > t0 else 0.0


def _run(argv: list[Any], env: dict | None = None, timeout: float = 120) -> tuple[int, str]:
    try:
        p = subprocess.run([str(a) for a in argv], capture_output=True, text=True, errors="replace", env=env,
                           timeout=timeout)
        return p.returncode, (p.stdout or "") + (p.stderr or "")
    except subprocess.TimeoutExpired:
        return -1, "timed out"
    except OSError as e:
        return -1, str(e)


def _tail(text: str, n: int = 15) -> str:
    return "\n".join([r for r in text.strip().splitlines() if r.strip()][-n:])


def _code_version() -> str:
    h = hashlib.sha256()
    for p in sorted(PACKAGE_DIR.glob("*.py")) + [PACKAGE_DIR / "static" / "dist" / "app.js"]:
        try:
            h.update(p.read_bytes())
        except OSError:
            pass
    return h.hexdigest()[:16]


# ------------------------------------------------------------------------ web app
@dataclass
class AppServer:
    url: str
    port: int
    key: str
    data_dir: Path
    note: str = ""


def _sqlite_works(folder: Path) -> bool:
    try:
        folder.mkdir(parents=True, exist_ok=True)
        probe = folder / ".write-test.db"
        con = sqlite3.connect(probe)
        con.execute("pragma journal_mode=wal")
        con.execute("create table if not exists t(x)")
        con.execute("insert into t values (1)")
        con.commit()
        con.close()
        for suffix in ("", "-wal", "-shm"):
            Path(str(probe) + suffix).unlink(missing_ok=True)
        return True
    except (OSError, sqlite3.Error):
        return False


def default_data_dir() -> Path:
    env = os.environ.get("CHAT_DATA_DIR")
    return Path(env) if env else Path.cwd() / "foxfire-data"


def fetch_tokenizer(dest: Path) -> Path | None:
    """tokenizer.json from the original model, for exact token counts (the app estimates without it)."""
    if dest.is_file():
        return dest
    try:
        from huggingface_hub import hf_hub_download
    except ImportError:
        return None
    for repo in TOKENIZER_SOURCES:
        try:
            got = Path(hf_hub_download(repo, "tokenizer.json", local_dir=str(dest.parent), etag_timeout=20))
            if got != dest and got.is_file():
                shutil.copyfile(got, dest)
            return dest
        except Exception:  # noqa: BLE001 - optional; try the next source
            continue
    return None


def ensure_app(data_dir: str | Path | None = None, port: int = APP_PORT) -> AppServer:
    """Start the chat web app (it needs no GPU) or reconnect to the one already running."""
    data = Path(data_dir) if data_dir else default_data_dir()
    note = ""
    if not _sqlite_works(data):
        fallback = RUNTIME_DIR / "data"
        note = f"{data} is not writable, so chats are kept in {fallback} for this session only."
        data = fallback
        data.mkdir(parents=True, exist_ok=True)
    key = _secret(data / ".access-key")
    tokenizer = RUNTIME_DIR / "tokenizer" / "tokenizer.json"
    url = f"http://{LOCAL}:{port}"
    config = {"port": port, "data": str(data), "key": hashlib.sha256(key.encode()).hexdigest()[:12],
              "llm": f"http://{LOCAL}:{MODEL_PORT}/v1", "code": _code_version(), "root": str(APP_ROOT)}
    info = read_service("app")
    if info and info["alive"] and info.get("config") == config and _http_status(url + "/api/auth") == 200:
        return AppServer(url, port, key, data, note)
    stop_service("app")
    if not _port_free(port):
        raise RuntimeError(f"Port {port} is taken by another program. Restart the notebook, or set "
                           f"FOXFIRE_APP_PORT to a free port.")
    env = dict(os.environ)
    env.update({
        "CHAT_DATA_DIR": str(data), "APP_ACCESS_KEY": key, "LLM_BASE_URL": config["llm"],
        "LLM_API_KEY": llm_key(), "LLM_BACKEND": "auto", "TOKENIZER_PATH": str(tokenizer),
        "PYTHONPATH": os.pathsep.join([str(APP_ROOT)] + [p for p in env.get("PYTHONPATH", "").split(os.pathsep) if p]),
    })
    spawn("app", [sys.executable, "-m", "uvicorn", "charchat.server:app", "--host", LOCAL, "--port", port,
                  "--log-level", "warning", "--no-access-log"], env=env, cwd=APP_ROOT,
          meta={"config": config, "url": url, "data": str(data)})
    _wait_http(url + "/api/auth", "app", timeout=90)
    threading.Thread(target=fetch_tokenizer, args=(tokenizer,), name="foxfire-tokenizer", daemon=True).start()
    return AppServer(url, port, key, data, note)


def restart_app() -> AppServer:
    """Stop the chat app and start it again with the same data folder."""
    info = read_service("app") or {}
    stop_service("app")
    return ensure_app(info.get("data"))


# ------------------------------------------------------------------- llama.cpp
def llamacpp_release() -> dict:
    """The newest llama.cpp release with a Linux x64 CUDA build (FOXFIRE_LLAMACPP_TAG pins one).

    Returns {"tag", "candidates": [(label, archive url, CUDA runtime url), ...]} in preference order."""
    tag = os.environ.get("FOXFIRE_LLAMACPP_TAG", "").strip()
    assets: dict[str, str] = {}
    try:
        api = "https://api.github.com/repos/ggml-org/llama.cpp/releases/" + (f"tags/{tag}" if tag else "latest")
        with _web(30) as c:
            r = c.get(api, headers={"Accept": "application/vnd.github+json"})
            r.raise_for_status()
            rel = r.json()
        tag = rel["tag_name"]
        assets = {a["name"]: a["browser_download_url"] for a in rel.get("assets", [])}
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        # Anonymous API calls are limited per address; the release page redirect is not.
        if not tag:
            try:
                with _web(30) as c:
                    loc = c.get("https://github.com/ggml-org/llama.cpp/releases/latest",
                                follow_redirects=False).headers.get("location", "")
            except httpx.HTTPError as e:
                raise JobError(f"Could not reach GitHub to find llama.cpp: {e}") from e
            m = re.search(r"/releases/tag/([^/?#]+)", loc)
            if not m:
                raise JobError("Could not find the latest llama.cpp release on GitHub.") from None
            tag = m.group(1)
    labels = list(LLAMACPP_CUDA_LABELS)
    for name in sorted(assets):   # also accept CUDA versions this list does not know yet
        m = re.fullmatch(rf"llama-{re.escape(tag)}-bin-ubuntu-cuda-([\d.]+)-x64\.tar\.gz", name)
        if m and m.group(1) not in labels:
            labels.append(m.group(1))
    base = f"https://github.com/ggml-org/llama.cpp/releases/download/{tag}/"
    cands = []
    for label in labels:
        main = f"llama-{tag}-bin-ubuntu-cuda-{label}-x64.tar.gz"
        rt = f"cudart-llama-{tag}-bin-ubuntu-cuda-{label}-x64.tar.gz"
        if not assets or (main in assets and rt in assets):
            cands.append((label, assets.get(main, base + main), assets.get(rt, base + rt)))
    if not cands:
        raise JobError(f"llama.cpp release {tag} has no Linux CUDA build.",
                       hint="Set FOXFIRE_LLAMACPP_TAG to an older release, or choose the vLLM engine.")
    return {"tag": tag, "candidates": cands}


def _extract(archive: Path, dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive) as tar:
        if hasattr(tarfile, "data_filter"):
            tar.extractall(dest, filter="data")
            return
        root = dest.resolve()
        for m in tar.getmembers():
            target = (dest / m.name).resolve()
            if root not in target.parents and target != root:
                raise JobError(f"Refusing to unpack {m.name}: it points outside the folder.")
            if (m.issym() or m.islnk()) and (m.linkname.startswith("/") or ".." in Path(m.linkname).parts):
                raise JobError(f"Refusing to unpack link {m.name} -> {m.linkname}.")
        tar.extractall(dest)


def _ldd_missing(files: list[Path], env: dict) -> set[str]:
    if not shutil.which("ldd"):
        return set()
    missing: set[str] = set()
    for f in files:
        _, out = _run(["ldd", f], env=env, timeout=30)
        missing |= {line.split("=>")[0].strip() for line in out.splitlines() if "not found" in line}
    return missing


def _bundled_libgomp() -> Path | None:
    """A libgomp that an installed wheel already carries (wheels rename it; the copy works anyway)."""
    import site

    dirs: set[str] = {p for p in sys.path if p.endswith("site-packages")}
    try:
        dirs |= set(site.getsitepackages())
    except AttributeError:
        pass
    for d in sorted(dirs):
        for pattern in ("*.libs/libgomp*.so*", "torch/lib/libgomp*.so*"):
            for p in Path(d).glob(pattern):
                if p.is_file():
                    return p
    return None


def fetch_libgomp(dest_dir: Path, cancel: threading.Event | None = None) -> Path:
    """Copy libgomp (GNU OpenMP) out of the scikit-learn wheel on PyPI, which bundles it."""
    with _web(30) as c:
        meta = c.get("https://pypi.org/pypi/scikit-learn/json").json()
    wheels = [u["url"] for u in meta.get("urls", []) if u["filename"].endswith(".whl")
              and "manylinux" in u["filename"] and "x86_64" in u["filename"]]
    if not wheels:
        raise JobError("Could not find a scikit-learn wheel to take libgomp from.")
    whl = _fetch(wheels[0], dest_dir / "scikit_learn.whl", cancel=cancel)
    try:
        with zipfile.ZipFile(whl) as z:
            name = next((n for n in z.namelist() if re.search(r"(^|/)libgomp[^/]*\.so", n)), None)
            if not name:
                raise JobError("The scikit-learn wheel has no libgomp.")
            out = dest_dir / "libgomp.so.1"
            out.write_bytes(z.read(name))
    finally:
        whl.unlink(missing_ok=True)
    return out


def llamacpp_env(bin_dir: Path) -> dict:
    env = dict(os.environ)
    env["LD_LIBRARY_PATH"] = os.pathsep.join([str(bin_dir)] + [p for p in env.get("LD_LIBRARY_PATH", "").split(os.pathsep) if p])
    return env


def _has_flag(help_text: str, flag: str) -> bool:
    return re.search(rf"(^|[\s,]){re.escape(flag)}([\s,=]|$)", help_text, re.M) is not None


def _hint_for(log: str) -> str:
    low = log.lower()
    if "glibc" in low or "glibcxx" in low:
        return ("This machine's system libraries are older than the ones the llama.cpp build expects. "
                "Choose the vLLM engine instead.")
    if "out of memory" in low or "cudamalloc failed" in low or "failed to allocate" in low:
        return "The GPU ran out of memory. Choose a shorter context, or stop other programs that use the GPU."
    if "no usable gpu" in low or "no cuda" in low or "cuda driver" in low:
        return "The GPU is not usable from this process. Restart the notebook and check that the GPU is selected."
    return ""


# ------------------------------------------------------------------------- the job
STEPS = (("machine", "Check the GPU and disk"), ("engine", "Install the inference engine"),
         ("weights", "Download the model"), ("server", "Load the model onto the GPU"))

DOWNLOAD_SCRIPT = """
import json, sys
from huggingface_hub import snapshot_download
path = snapshot_download(**json.loads(sys.argv[1]))
print("finished:", path, flush=True)
"""


class ModelJob:
    """Checks the machine, installs the engine, downloads the weights and starts the model server."""

    def __init__(self, engine: str, context: int):
        if engine not in ENGINES:
            raise ValueError(f"Unknown engine {engine!r}")
        self.engine = ENGINES[engine]
        self.context = int(context)
        self.config = {"engine": engine, "context": self.context}
        self.state = "running"                 # running | done | failed | cancelled
        self.error = ""
        self.hint = ""
        self.started = time.time()
        self.finished: float | None = None
        self.steps = [{"key": k, "title": t, "status": "pending", "detail": "", "progress": None} for k, t in STEPS]
        self._cancel = threading.Event()
        self._lock = threading.Lock()
        self._thread = threading.Thread(target=self._main, name="foxfire-model", daemon=True)
        self.bin_dir: Path | None = None
        self.venv: Path | None = None
        self.model_dir: Path | None = None
        self.files: list[tuple[str, int]] = []

    # -- public
    def start(self) -> ModelJob:
        self._thread.start()
        return self

    def mark_running_already(self) -> ModelJob:
        for s in self.steps:
            s.update(status="done", detail="Already running" if s["key"] == "server" else "")
        self.state, self.finished = "done", time.time()
        return self

    @property
    def running(self) -> bool:
        return self.state == "running"

    def cancel(self) -> None:
        self._cancel.set()

    def snapshot(self) -> dict:
        with self._lock:
            return {"engine": self.engine.title, "alias": self.engine.alias, "context": self.context,
                    "state": self.state, "error": self.error, "hint": self.hint,
                    "elapsed": (self.finished or time.time()) - self.started,
                    "steps": [dict(s) for s in self.steps]}

    # -- plumbing
    def _set(self, key: str, **fields: Any) -> None:
        with self._lock:
            for s in self.steps:
                if s["key"] == key:
                    s.update(fields)

    def _check(self) -> None:
        if self._cancel.is_set():
            raise Cancelled()

    def _main(self) -> None:
        current = ""
        plan = {"machine": self._machine, "engine": self._install, "weights": self._download, "server": self._serve}
        try:
            for key, _ in STEPS:
                current = key
                self._check()
                self._set(key, status="running")
                detail = plan[key]()
                self._set(key, status="done", progress=None, **({"detail": detail} if detail else {}))
            self.state = "done"
        except Cancelled:
            self._set(current, status="cancelled", progress=None)
            self.state = "cancelled"
            for name in ("download", "install"):
                stop_service(name)
        except JobError as e:
            self._set(current, status="failed", progress=None)
            self.error, self.hint, self.state = str(e), e.hint, "failed"
        except Exception as e:  # noqa: BLE001 - show every failure in the notebook
            self._set(current, status="failed", progress=None)
            self.error, self.state = f"{type(e).__name__}: {e}", "failed"
        finally:
            self.finished = time.time()

    # -- step 1
    def _machine(self) -> str:
        running = read_service("model")
        if running and running["alive"]:
            self._set("machine", detail="Stopping the model server that is running now…")
            stop_service("model", timeout=60)
        if self.engine.key == "fake":
            return "Test mode: no GPU needed"
        if platform.machine() not in ("x86_64", "AMD64"):
            raise JobError(f"This notebook supports x86-64 machines; this one is {platform.machine()}.")
        gpus = gpu_info()
        if not gpus:
            raise JobError("No NVIDIA GPU is visible to this notebook.",
                           hint="In molab, open the notebook specs (the resources button at the top), choose the "
                                "RTX Pro 6000 (Blackwell) GPU, save and restart. Then run the notebook again.")
        g = gpus[0]
        total, used = g["total_mib"] / 1024, g["used_mib"] / 1024
        need = self.engine.weights_gib + KV_GIB_PER_1K * self.context / 1024 * (0.5 if self.context > 32768 else 1) + 3
        if total < need:
            raise JobError(f"{g['name']} has {total:.0f} GiB of memory; this model needs about {need:.0f} GiB.",
                           hint="Choose the RTX Pro 6000 (96 GB) in the notebook specs, or a shorter context.")
        parts = [f"{g['name']} · {total:.0f} GiB · driver {g['driver']}"]
        if used > 3:
            parts.append(f"{used:.0f} GiB already in use by another program")
        ram = memory_limit_gib()
        if ram:
            parts.append(f"{ram:.0f} GiB RAM")
        return " · ".join(parts)

    # -- step 2
    def _install(self) -> str:
        if self.engine.key == "llamacpp":
            return self._install_llamacpp()
        if self.engine.key == "vllm":
            return self._install_vllm()
        return "Nothing to install"

    def _install_llamacpp(self) -> str:
        root = RUNTIME_DIR / "llama.cpp"
        marker = root / "ready.json"
        try:
            ready = json.loads(marker.read_text())
            if (Path(ready["bin_dir"]) / "llama-server").is_file():
                self.bin_dir = Path(ready["bin_dir"])
                return f"llama.cpp {ready['tag']} (CUDA {ready['label']}), already installed"
        except (OSError, ValueError, KeyError):
            pass
        dl = root / "downloads"
        custom = os.environ.get("FOXFIRE_LLAMACPP_URL"), os.environ.get("FOXFIRE_LLAMACPP_CUDART_URL")
        if custom[0] and custom[1]:   # a build of your choice: both archives, laid out like the official ones
            tag, cands = os.environ.get("FOXFIRE_LLAMACPP_TAG") or "custom", [("custom", custom[0], custom[1])]
        else:
            self._set("engine", detail="Looking up the newest llama.cpp release…")
            rel = llamacpp_release()
            tag, cands = rel["tag"], rel["candidates"]
        last_error: Exception | None = None
        archives: list[Path] = []
        chosen = ""
        for label, main_url, rt_url in cands:   # the guessed names of a CUDA build may not exist: try the next
            try:
                archives = []
                for what, url in (("llama.cpp", main_url), ("CUDA runtime", rt_url)):
                    def progress(done: int, total: int, what: str = what) -> None:
                        self._set("engine", detail=f"Downloading {what} {tag}: {fmt_bytes(done)}"
                                                   + (f" of {fmt_bytes(total)}" if total else ""),
                                  progress=done / total if total else None)
                    archives.append(_fetch(url, dl / url.rsplit("/", 1)[-1], on_progress=progress, cancel=self._cancel))
                chosen = label
                break
            except JobError as e:
                last_error = e
                archives = []
        if not archives:
            raise JobError(f"Could not download llama.cpp {tag}: {last_error}",
                           hint="GitHub may be busy; run Start again in a minute, or choose the vLLM engine.")
        self._set("engine", detail="Unpacking…", progress=None)
        dest = root / tag
        shutil.rmtree(dest, ignore_errors=True)
        _extract(archives[0], dest)
        _extract(archives[1], dest / "_cudart")
        server = next((p for p in dest.rglob("llama-server") if p.is_file()), None)
        if server is None:
            raise JobError("The llama.cpp archive has no llama-server program.")
        bin_dir = server.parent
        for lib in (dest / "_cudart").rglob("*.so*"):
            if lib.is_file() and not (bin_dir / lib.name).exists():
                shutil.move(str(lib), str(bin_dir / lib.name))
        shutil.rmtree(dest / "_cudart", ignore_errors=True)
        server.chmod(0o755)
        self._check_llamacpp(bin_dir)
        marker.write_text(json.dumps({"tag": tag, "label": chosen, "bin_dir": str(bin_dir)}))
        shutil.rmtree(dl, ignore_errors=True)
        self.bin_dir = bin_dir
        return f"llama.cpp {tag} (CUDA {chosen})"

    def _check_llamacpp(self, bin_dir: Path) -> None:
        env = llamacpp_env(bin_dir)
        server = bin_dir / "llama-server"
        libs = [server] + sorted(bin_dir.glob("libggml-cuda*.so*"))[:1] + sorted(bin_dir.glob("libggml-cpu*.so*"))[:1]
        missing = _ldd_missing(libs, env)
        gomp = sorted(m for m in missing if m.startswith("libgomp"))
        if gomp:  # GNU OpenMP is not part of every slim image
            self._set("engine", detail="Adding the OpenMP library llama.cpp needs…")
            src = _bundled_libgomp() or fetch_libgomp(RUNTIME_DIR / "libgomp", self._cancel)
            for name in gomp:
                shutil.copyfile(src, bin_dir / name)
            missing = _ldd_missing(libs, env)
        if missing:
            raise JobError("llama.cpp needs system libraries this machine does not have: " + ", ".join(sorted(missing)),
                           hint="Choose the vLLM engine instead.")
        self._set("engine", detail="Checking that llama.cpp runs and sees the GPU…")
        code, out = _run([server, "--version"], env=env, timeout=60)
        if code != 0:
            raise JobError("llama.cpp does not run on this machine:\n" + _tail(out), hint=_hint_for(out))
        code, out = _run([server, "--list-devices"], env=env, timeout=180)
        devices = out.split("Available devices:")[-1]
        if self.engine.key == "llamacpp" and "CUDA" not in devices:
            raise JobError("llama.cpp cannot use the GPU:\n" + _tail(out),
                           hint=_hint_for(out) or "Restart the notebook with the GPU selected, or choose the vLLM engine.")

    def _find_uv(self) -> list[str]:
        for cand in (shutil.which("uv"), str(Path(sys.executable).parent / "uv")):
            if cand and Path(cand).is_file():
                return [cand]
        if _run([sys.executable, "-m", "uv", "--version"])[0] == 0:
            return [sys.executable, "-m", "uv"]
        self._set("engine", detail="Installing uv…")
        if _run([sys.executable, "-m", "pip", "--version"])[0] != 0:
            _run([sys.executable, "-m", "ensurepip", "--upgrade"], timeout=300)
        code, out = _run([sys.executable, "-m", "pip", "install", "--quiet", "uv"], timeout=600)
        if code != 0 or _run([sys.executable, "-m", "uv", "--version"])[0] != 0:
            raise JobError("Could not install uv, which sets up vLLM:\n" + _tail(out))
        return [sys.executable, "-m", "uv"]

    def _step_process(self, step: str, name: str, argv: list[Any], label: str, timeout: float,
                      env: dict | None = None) -> None:
        """Run a setup command as a service, showing its latest log line until it ends."""
        spawn(name, argv, env=env)
        t0 = time.time()
        while read_service(name) and read_service(name)["alive"]:
            if self._cancel.is_set():
                stop_service(name)
                raise Cancelled()
            if time.time() - t0 > timeout:
                stop_service(name)
                raise JobError(f"{label} took longer than {fmt_time(timeout)}:\n{log_tail(name, 15)}")
            last = (log_tail(name, 1) or "").strip()
            note = f": {last[:140]}" if last and not last.startswith("=====") else ""
            self._set(step, detail=f"{label} ({fmt_time(time.time() - t0)})" + note)
            time.sleep(1)
        code = exit_code(name)
        tail = log_tail(name, 20)
        stop_service(name)
        if code not in (0, None):
            raise JobError(f"{label} failed (exit code {code}):\n{tail}")

    def _install_vllm(self) -> str:
        venv = RUNTIME_DIR / "vllm-venv"
        marker = venv / ".foxfire-ready"
        if marker.is_file() and (venv / "bin" / "vllm").is_file():
            return f"vLLM {marker.read_text().strip()}, already installed"
        uv = self._find_uv()
        shutil.rmtree(venv, ignore_errors=True)
        self._step_process("engine", "install", uv + ["venv", venv, "--python", "3.12"],
                           "Creating a Python 3.12 environment", 900)
        self._step_process("engine", "install", uv + ["pip", "install", "--python", venv / "bin" / "python",
                                                      f"vllm=={VLLM_VERSION}", "--torch-backend=cu130"],
                           f"Installing vLLM {VLLM_VERSION} (a few GB)", 3600)
        try:  # precompiled attention kernels, so the first start does not need a compiler
            self._step_process("engine", "install", [venv / "bin" / "vllm", "download-kernels"],
                               "Fetching precompiled kernels", 1200)
        except JobError:
            pass
        marker.write_text(VLLM_VERSION)
        self.venv = venv
        return f"vLLM {VLLM_VERSION}"

    # -- step 3
    def _choose_models_dir(self, total: int) -> Path:
        cands = models_dir_candidates()
        for base in cands:   # a folder that already has the files wins
            d = base / self.engine.key
            if self.files and all((d / f).is_file() and (d / f).stat().st_size == s for f, s in self.files):
                return d
        for base in cands:
            d = base / self.engine.key
            have = sum(s for f, s in self.files if (d / f).is_file() and (d / f).stat().st_size == s)
            if _free_bytes(base) >= total - have + 2 * GB:
                return d
        table = "\n".join(f"  {p}: {fmt_bytes(free)} free" for p, free in disk_table())
        raise JobError(f"Not enough disk space for {fmt_bytes(total)} of weights:\n{table}",
                       hint="Free some space, or set FOXFIRE_MODELS_DIR to a disk with more room.")

    def _bytes_present(self, d: Path) -> int:
        done = 0
        for f, size in self.files:
            p = d / f
            if p.is_file():
                done += min(p.stat().st_size, size)
        partial = d / ".cache" / "huggingface" / "download"
        for dirpath, _, names in os.walk(partial):
            for n in names:
                if n.endswith(".incomplete"):
                    try:
                        st = os.stat(os.path.join(dirpath, n))
                    except OSError:
                        continue
                    blocks = getattr(st, "st_blocks", 0) * 512
                    done += min(blocks, st.st_size) if blocks else st.st_size
        return done

    def _download(self) -> str:
        if self.engine.key == "fake":
            for i in range(1, 11):
                self._check()
                self._set("weights", progress=i / 10, detail=f"Pretending to download: {i * 10}%")
                time.sleep(0.2)
            return "Nothing to download in test mode"
        from huggingface_hub import HfApi

        self._set("weights", detail=f"Listing the files of {self.engine.repo}…")
        try:
            info = HfApi().model_info(self.engine.repo, files_metadata=True)
        except Exception as e:  # noqa: BLE001
            raise JobError(f"Could not read {self.engine.repo} on Hugging Face: {e}",
                           hint="Check the internet connection. If the model is gated, set HF_TOKEN.") from e
        rx = re.compile(self.engine.files)
        self.files = sorted((s.rfilename, int(s.size or 0)) for s in info.siblings or [] if rx.search(s.rfilename))
        if not self.files:
            raise JobError(f"{self.engine.repo} has no files that match {self.engine.files}.")
        total = sum(s for _, s in self.files)
        d = self._choose_models_dir(total)
        self.model_dir = d
        if all((d / f).is_file() and (d / f).stat().st_size == s for f, s in self.files):
            return f"{fmt_bytes(total)} in {d} (already downloaded)"
        stop_service("download")
        args = {"repo_id": self.engine.repo, "revision": info.sha, "local_dir": str(d),
                "allow_patterns": [f for f, _ in self.files], "max_workers": 8}
        env = dict(os.environ)
        env.update({"HF_XET_HIGH_PERFORMANCE": "1", "HF_HUB_DISABLE_PROGRESS_BARS": "1",
                    "HF_HUB_DISABLE_TELEMETRY": "1"})
        rate = _Rate()
        for attempt in range(1, 4):
            spawn("download", [sys.executable, "-I", "-c", DOWNLOAD_SCRIPT, json.dumps(args)], env=env)
            while (svc := read_service("download")) and svc["alive"]:
                self._check()
                done = self._bytes_present(d)
                speed = rate.add(done)
                left = f" · about {fmt_time((total - done) / speed)} left" if speed > 1e6 else ""
                self._set("weights", progress=min(done / total, 1.0),
                          detail=f"{fmt_bytes(done)} of {fmt_bytes(total)} · {speed / 1e6:.0f} MB/s{left}")
                time.sleep(1)
            code = exit_code("download")
            tail = log_tail("download", 12)
            stop_service("download")
            if code in (0, None) and all((d / f).is_file() and (d / f).stat().st_size == s for f, s in self.files):
                break
            if attempt == 3:
                raise JobError(f"The download failed:\n{tail}",
                               hint="Run Start again to resume; finished files are kept.")
            self._set("weights", detail=f"The download stopped; trying again ({attempt}/3)…")
            time.sleep(5 * attempt)
        return f"{fmt_bytes(total)} in {d}"

    # -- step 4
    def _serve(self) -> str:
        stop_service("model")
        if not _port_free(MODEL_PORT):
            raise JobError(f"Port {MODEL_PORT} is taken by another program.",
                           hint="Restart the notebook, or set FOXFIRE_MODEL_PORT to a free port.")
        meta = {"config": self.config, "engine": self.engine.key, "alias": self.engine.alias,
                "title": self.engine.title, "context": self.context}
        key = llm_key()
        if self.engine.key == "llamacpp":
            self._spawn_llamacpp(key, meta)
            timeout = 1800
        elif self.engine.key == "vllm":
            self._spawn_vllm(key, meta)
            timeout = 3600
        else:
            env = dict(os.environ, FAKE_DELAY=os.environ.get("FAKE_DELAY", "0.03"))
            spawn("model", [sys.executable, "-m", "uvicorn", "dev.fake_llm:app", "--host", LOCAL, "--port", MODEL_PORT,
                            "--log-level", "warning"], env=env, cwd=APP_ROOT, meta=meta)
            timeout = 60
        self._wait_model(timeout)
        return f"Ready: {self.engine.alias}, {self.context // 1024}K context"

    def _spawn_llamacpp(self, key: str, meta: dict) -> None:
        assert self.bin_dir and self.model_dir
        ggufs = sorted(self.model_dir.rglob("*-00001-of-*.gguf")) or sorted(self.model_dir.rglob("*.gguf"))
        if not ggufs:
            raise JobError(f"No .gguf file found in {self.model_dir}.")
        env = llamacpp_env(self.bin_dir)
        server = self.bin_dir / "llama-server"
        help_text = _run([server, "--help"], env=env, timeout=60)[1]
        argv: list[Any] = [server, "-m", ggufs[0], "--alias", self.engine.alias,
                           "-ngl", "all" if "'all'" in help_text else "999", "-c", self.context,
                           "-np", "1", "--host", LOCAL, "--port", MODEL_PORT]
        argv += ["-fa", "on"] if "on|off|auto" in help_text else ["-fa"]
        if self.context > 32768:   # an 8-bit cache halves its size, so 64K fits next to the weights
            argv += ["-ctk", "q8_0", "-ctv", "q8_0"]
        if _has_flag(help_text, "--load-mode"):
            argv += ["--load-mode", "none"]   # read instead of mmap: keeps the 70 GB file out of RAM
        elif _has_flag(help_text, "--no-mmap"):
            argv += ["--no-mmap"]
        if _has_flag(help_text, "--cache-ram"):
            argv += ["--cache-ram", "4096"]
        for flag in ("--no-ui", "--no-webui"):
            if _has_flag(help_text, flag):
                argv.append(flag)
                break
        if _has_flag(help_text, "--reasoning-format"):
            argv += ["--reasoning-format", "none"]
        if _has_flag(help_text, "--api-key-file"):
            key_file = RUNTIME_DIR / "llm_key"
            argv += ["--api-key-file", key_file]
        else:
            argv += ["--api-key", key]
        spawn("model", argv, env=env, meta=meta)

    def _spawn_vllm(self, key: str, meta: dict) -> None:
        assert self.venv and self.model_dir
        argv: list[Any] = [self.venv / "bin" / "vllm", "serve", self.model_dir,
                           "--served-model-name", self.engine.alias, "--host", LOCAL, "--port", MODEL_PORT,
                           "--max-model-len", self.context, "--gpu-memory-utilization", "0.92",
                           "--max-num-seqs", "8", "--dtype", "bfloat16", "--generation-config", "vllm"]
        if self.context > 32768:
            argv += ["--kv-cache-dtype", "fp8"]
        env = dict(os.environ, VLLM_API_KEY=key, HF_HUB_OFFLINE="1", VLLM_NO_USAGE_STATS="1",
                   DO_NOT_TRACK="1")
        spawn("model", argv, env=env, meta=meta)

    def _wait_model(self, timeout: float) -> None:
        t0 = time.time()
        expected = self.engine.weights_gib
        gpu_seen = 0.0
        next_gpu = 0.0
        while True:
            if self._cancel.is_set():
                stop_service("model")
                raise Cancelled()
            if _http_status(f"http://{LOCAL}:{MODEL_PORT}/health") == 200:
                return
            info = read_service("model")
            if not info or not info["alive"]:
                code = exit_code("model")
                log = log_tail("model", 25)
                hint = _hint_for(log)
                if code in (-9, 137) and not hint:
                    hint = "The process was killed, most likely because the machine ran out of RAM."
                raise JobError(f"The model server stopped while loading (exit code {code}):\n{log}", hint=hint)
            elapsed = time.time() - t0
            if elapsed > timeout:
                stop_service("model")
                raise JobError(f"The model server did not become ready within {fmt_time(timeout)}:\n{log_tail('model', 20)}")
            if expected and time.time() >= next_gpu:
                next_gpu = time.time() + 3
                gpus = gpu_info()
                gpu_seen = gpus[0]["used_mib"] / 1024 if gpus else 0.0
            if expected and gpu_seen:
                self._set("server", progress=min(gpu_seen / expected, 0.99),
                          detail=f"Loading: {gpu_seen:.1f} GiB on the GPU · {fmt_time(elapsed)}")
            else:
                self._set("server", progress=None, detail=f"Starting · {fmt_time(elapsed)}")
            time.sleep(1)


def model_ready() -> bool:
    return _http_status(f"http://{LOCAL}:{MODEL_PORT}/health") == 200


def current_job() -> ModelJob | None:
    return _job


def start_model(engine: str, context: int) -> ModelJob:
    """Start (or reconnect to) the model server in the background; follow it with current_job()."""
    global _job
    if _job is not None and _job.running:
        return _job
    config = {"engine": engine, "context": int(context)}
    info = read_service("model")
    if info and info["alive"] and info.get("config") == config and model_ready():
        _job = ModelJob(engine, context).mark_running_already()
    else:
        _job = ModelJob(engine, context).start()
    return _job


def stop_model() -> None:
    """Cancel a start that is under way and stop the model server."""
    global _job
    if _job is not None and _job.running:
        _job.cancel()
        _job._thread.join(timeout=30)
    for name in ("download", "install", "model"):
        stop_service(name)
    _job = None


# ------------------------------------------------------------------------- tunnel
def start_tunnel(port: int = APP_PORT, timeout: float = 90) -> str:
    """Open a Cloudflare quick tunnel to the chat app and return its https URL."""
    info = read_service("tunnel")
    if info and info["alive"] and info.get("url") and info.get("port") == port:
        return info["url"]
    stop_service("tunnel")
    exe = RUNTIME_DIR / "bin" / "cloudflared"
    if not exe.is_file():
        _fetch(os.environ.get("FOXFIRE_CLOUDFLARED_URL", CLOUDFLARED_URL), exe)
        exe.chmod(0o755)
    home = RUNTIME_DIR / "cloudflared-home"   # an empty HOME: a stray ~/.cloudflared/config.yml breaks quick tunnels
    home.mkdir(parents=True, exist_ok=True)
    log = LOG_DIR / "tunnel.log"
    start = log.stat().st_size if log.exists() else 0
    spawn("tunnel", [exe, "tunnel", "--no-autoupdate", "--url", f"http://{LOCAL}:{port}"],
          env=dict(os.environ, HOME=str(home)), meta={"port": port})
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with open(log, "rb") as f:
                f.seek(start)
                text = f.read().decode("utf-8", "replace")
        except OSError:
            text = ""
        m = re.search(r"https://(?!api\.)[-a-z0-9]+\.trycloudflare\.com", text)
        if m:
            _update_service("tunnel", url=m.group(0))
            return m.group(0)
        svc = read_service("tunnel")
        if not svc or not svc["alive"]:
            raise RuntimeError("cloudflared stopped:\n" + log_tail("tunnel", 15))
        time.sleep(0.5)
    stop_service("tunnel")
    raise TimeoutError("cloudflared did not report a URL in time:\n" + log_tail("tunnel", 15))


def stop_tunnel() -> bool:
    return stop_service("tunnel")


def stop_all() -> None:
    stop_tunnel()
    stop_model()
    stop_service("app")


# ------------------------------------------------------------------------- status
def status_report() -> dict:
    app, model, tunnel = read_service("app"), read_service("model"), read_service("tunnel")
    return {
        "app": {"running": bool(app and app["alive"]), "url": (app or {}).get("url"), "data": (app or {}).get("data"),
                "ok": bool(app and app["alive"] and _http_status(app["url"] + "/api/auth") == 200)},
        "model": {"running": bool(model and model["alive"]), "ready": bool(model and model["alive"] and model_ready()),
                  "title": (model or {}).get("title"), "alias": (model or {}).get("alias"),
                  "context": (model or {}).get("context")},
        "tunnel": {"running": bool(tunnel and tunnel["alive"]), "url": (tunnel or {}).get("url")},
        "gpus": gpu_info(),
        "job": _job.snapshot() if _job else None,
    }


_ACCENT, _OK, _BAD = "#1a5eff", "#00a888", "#e5484d"
_BASE = "font: 14px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; max-width: 820px;"


def _bar(fraction: float | None) -> str:
    if fraction is None:
        return ""
    pct = max(0.0, min(1.0, fraction)) * 100
    return ("<div style='height:6px;border-radius:3px;margin-top:6px;overflow:hidden;"
            "background:color-mix(in srgb, currentColor 14%, transparent)'>"
            f"<div style='height:100%;width:{pct:.1f}%;background:{_ACCENT};border-radius:3px'></div></div>")


def render_job(snap: dict | None, idle: str = "Choose the settings above and press <b>Start</b>.") -> str:
    """HTML for the progress of a ModelJob.snapshot(); `idle` (HTML) when there is none."""
    if not snap:
        return f"<div style=\"{_BASE} opacity:.75\">{idle}</div>"
    icons = {"done": ("✓", _OK), "running": ("●", _ACCENT), "pending": ("○", "currentColor"),
             "failed": ("✕", _BAD), "cancelled": ("–", "currentColor")}
    state = {"running": "Working", "done": "Ready", "failed": "Stopped with an error", "cancelled": "Cancelled"}
    rows = []
    for s in snap["steps"]:
        icon, color = icons.get(s["status"], ("○", "currentColor"))
        dim = "opacity:.55;" if s["status"] in ("pending", "cancelled") else ""
        detail = f"<div style='opacity:.75;white-space:pre-wrap'>{html.escape(s['detail'])}</div>" if s["detail"] else ""
        bar = _bar(s["progress"]) if s["status"] == "running" else ""
        rows.append(f"<div style='display:grid;grid-template-columns:22px 1fr;gap:6px;padding:6px 0;{dim}'>"
                    f"<div style='color:{color};font-weight:700'>{icon}</div>"
                    f"<div><div style='font-weight:600'>{html.escape(s['title'])}</div>{detail}{bar}</div></div>")
    head = (f"<div style='display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:4px'>"
            f"<b>{html.escape(snap['engine'])}</b><span style='opacity:.75'>{snap['context'] // 1024}K context</span>"
            f"<span style='opacity:.75'>· {state.get(snap['state'], snap['state'])} · {fmt_time(snap['elapsed'])}</span></div>")
    error = ""
    if snap["state"] == "failed":
        hint = f"<div style='margin-top:6px'>{html.escape(snap['hint'])}</div>" if snap["hint"] else ""
        error = (f"<div style='margin-top:8px;padding:10px 12px;border-radius:8px;border:1px solid {_BAD}'>"
                 f"<div style='white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:12.5px'>"
                 f"{html.escape(snap['error'])}</div>{hint}</div>")
    return f"<div style=\"{_BASE}\">{head}{''.join(rows)}{error}</div>"


def render_status(rep: dict) -> str:
    """HTML table of the services from status_report()."""
    def row(name: str, state: str, color: str, detail: str) -> str:
        return (f"<tr><td style='padding:4px 12px 4px 0;font-weight:600'>{name}</td>"
                f"<td style='padding:4px 12px 4px 0;color:{color};white-space:nowrap'>{state}</td>"
                f"<td style='padding:4px 0;opacity:.8'>{detail}</td></tr>")
    a, m, t = rep["app"], rep["model"], rep["tunnel"]
    rows = [row("Chat app", "Running" if a["ok"] else "Starting" if a["running"] else "Stopped",
                _OK if a["ok"] else _BAD, html.escape(f"{a['url'] or ''} · chats in {a['data'] or '?'}" if a["running"] else "")),
            row("Model server", "Ready" if m["ready"] else "Loading" if m["running"] else "Stopped",
                _OK if m["ready"] else _ACCENT if m["running"] else "currentColor",
                html.escape(f"{m['title']} · {m['alias']} · {(m['context'] or 0) // 1024}K context" if m["running"] else "")),
            row("Public link", "On" if t["running"] else "Off", _ACCENT if t["running"] else "currentColor",
                html.escape(t["url"] or ""))]
    for g in rep["gpus"]:
        rows.append(row("GPU", f"{g['used_mib'] / 1024:.1f} / {g['total_mib'] / 1024:.0f} GiB", "currentColor",
                        html.escape(f"{g['name']} · driver {g['driver']}")))
    return f"<table style=\"{_BASE} border-collapse:collapse\">{''.join(rows)}</table>"
