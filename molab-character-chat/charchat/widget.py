"""Show the chat app inside a notebook output cell (an anywidget).

A notebook sandbox has no inbound ports, so the browser cannot reach the app
server directly. Instead the page sends every request over the widget's message
channel; the kernel performs it on 127.0.0.1 and streams the response back in
chunks (see static/js/bridge.js for the browser half).

    from charchat.widget import chat_widget
    chat_widget("http://127.0.0.1:7860", access_key="...")   # last line of a cell
"""

from __future__ import annotations

import queue
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx

DIST = Path(__file__).resolve().parent / "static" / "dist"
CHUNK = 256 * 1024          # largest body piece per message
DROP_REQUEST = {"host", "connection", "keep-alive", "transfer-encoding", "content-length", "cookie", "upgrade",
                "accept-encoding"}
DROP_RESPONSE = {"connection", "keep-alive", "transfer-encoding", "content-length", "content-encoding", "set-cookie"}

_widget_class = None


def _make_class():
    """Build the widget class on first use, so importing this module never needs anywidget."""
    global _widget_class
    if _widget_class is not None:
        return _widget_class
    import anywidget
    import traitlets

    class ChatWidget(anywidget.AnyWidget):
        _esm = (DIST / "app.js").read_text("utf-8")
        _css = (DIST / "app.css").read_text("utf-8")
        height = traitlets.Unicode("820px").tag(sync=True)

        def __init__(self, base_url: str, access_key: str = "", height: str = "820px", workers: int = 16):
            super().__init__(height=height)
            self._key = access_key
            self._client = httpx.Client(base_url=base_url.rstrip("/"), timeout=httpx.Timeout(30.0, read=None))
            self._pool = ThreadPoolExecutor(max_workers=workers, thread_name_prefix="chat-bridge")
            self._aborted: set[str] = set()
            self._out_q: queue.Queue = queue.Queue()
            # One thread sends everything, in order (messages must not interleave).
            self._sender = threading.Thread(target=self._send_loop, name="chat-bridge-send", daemon=True)
            self._sender.start()
            self.on_msg(self._on_msg)

        # ------------------------------------------------------------- plumbing
        def _send_loop(self) -> None:
            while True:
                item = self._out_q.get()
                if item is None:
                    return
                msg, buffers = item
                try:
                    self.send(msg, buffers)
                except Exception:  # noqa: BLE001 - the page may be gone; keep serving others
                    pass

        def _out(self, msg: dict, buffers: list | None = None) -> None:
            self._out_q.put(({"ns": "cc", **msg}, buffers or []))

        def _on_msg(self, _widget, content, buffers) -> None:
            if not isinstance(content, dict) or content.get("ns") != "cc":
                return
            rid = str(content.get("id") or "")
            if content.get("t") == "req" and rid:
                body = bytes(buffers[0]) if buffers else b""
                self._pool.submit(self._proxy, rid, content, body)
            elif content.get("t") == "abort" and rid:
                self._aborted.add(rid)

        def _proxy(self, rid: str, msg: dict, body: bytes) -> None:
            url = str(msg.get("url") or "/")
            if not url.startswith("/") or url.startswith("//"):
                self._out({"t": "error", "id": rid, "error": "Only app URLs can be requested"})
                return
            method = str(msg.get("method") or "GET").upper()
            headers = {k: str(v) for k, v in (msg.get("headers") or {}).items() if k.lower() not in DROP_REQUEST}
            if self._key:
                headers["x-access-token"] = self._key
            try:
                with self._client.stream(method, url, headers=headers, content=body or None) as r:
                    head = {k: v for k, v in r.headers.items() if k.lower() not in DROP_RESPONSE}
                    self._out({"t": "head", "id": rid, "status": r.status_code, "statusText": r.reason_phrase,
                               "headers": head})
                    # iter_bytes() without a size yields data as it arrives, which keeps token streams live.
                    for data in r.iter_bytes():
                        if rid in self._aborted:
                            return
                        for i in range(0, len(data), CHUNK):
                            self._out({"t": "chunk", "id": rid}, [data[i:i + CHUNK]])
                self._out({"t": "end", "id": rid})
            except httpx.ConnectError:
                self._out({"t": "error", "id": rid,
                           "error": "The chat server is not running. Run the cell that starts it, then try again."})
            except Exception as e:  # noqa: BLE001 - report every failure to the page
                self._out({"t": "error", "id": rid, "error": f"{type(e).__name__}: {e}"})
            finally:
                self._aborted.discard(rid)

        def close(self) -> None:
            self._out_q.put(None)
            self._pool.shutdown(wait=False, cancel_futures=True)
            self._client.close()
            super().close()

    _widget_class = ChatWidget
    return ChatWidget


def chat_widget(base_url: str = "http://127.0.0.1:7860", access_key: str = "", height: str = "820px"):
    """Return the chat app as a widget. In marimo, wrap it: ``mo.ui.anywidget(chat_widget(...))``."""
    if not (DIST / "app.js").exists():
        raise FileNotFoundError(f"{DIST / 'app.js'} is missing. Build it with: npm install && npm run build")
    return _make_class()(base_url, access_key=access_key, height=height)
