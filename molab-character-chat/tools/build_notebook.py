"""Embed the chat app in the molab notebook, so that the one .py file is all molab needs.

    npm install && npm run build      # builds charchat/static/dist first
    python tools/build_notebook.py    # writes the bundle into molab_vulpecula_chat.py
    python tools/build_notebook.py --check   # fails if the notebook's bundle is out of date
"""

from __future__ import annotations

import base64
import io
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK = ROOT / "molab_vulpecula_chat.py"
BEGIN, END = "    # BEGIN APP BUNDLE\n", "    # END APP BUNDLE\n"


def bundle_files() -> list[Path]:
    static = ROOT / "charchat" / "static"
    # dev/fake_llm.py is the no-GPU test engine (shown only when FOXFIRE_DEV is set).
    return sorted(ROOT.glob("charchat/*.py")) + [static / "index.html", static / "favicon.svg",
                                                 static / "dist" / "app.js", static / "dist" / "app.css",
                                                 ROOT / "dev" / "fake_llm.py"]


def build_bundle() -> str:
    """The app as a base64 zip. Fixed timestamps keep it identical for identical sources."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for path in bundle_files():
            info = zipfile.ZipInfo(path.relative_to(ROOT).as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
            info.external_attr = 0o644 << 16
            z.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def embedded_bundle(text: str) -> str:
    block = text[text.index(BEGIN) + len(BEGIN):text.index(END)]
    return "".join(re.findall(r'"([A-Za-z0-9+/=]*)"', block))


def main() -> int:
    missing = [p for p in bundle_files() if not p.is_file()]
    if missing:
        print("Missing:", ", ".join(str(p.relative_to(ROOT)) for p in missing))
        print("Build the frontend first: npm install && npm run build")
        return 1
    bundle = build_bundle()
    text = NOTEBOOK.read_text("utf-8")
    if "--check" in sys.argv:
        if embedded_bundle(text) != bundle:
            print(f"{NOTEBOOK.name} has an outdated app bundle. Run: python tools/build_notebook.py")
            return 1
        print(f"{NOTEBOOK.name}: bundle is up to date")
        return 0
    lines = "".join(f'        "{bundle[i:i + 100]}"\n' for i in range(0, len(bundle), 100))
    block = f"    APP_BUNDLE = (\n{lines}    )\n"
    start, end = text.index(BEGIN) + len(BEGIN), text.index(END)
    NOTEBOOK.write_text(text[:start] + block + text[end:], "utf-8")
    print(f"{NOTEBOOK.name}: {len(bundle_files())} files, {len(bundle) / 1024:.0f} KiB of base64")
    return 0


if __name__ == "__main__":
    sys.exit(main())
