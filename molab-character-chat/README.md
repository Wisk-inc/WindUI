# foxfire: Vulpecula 70B character chat on molab

This folder runs [Sao10K/Llama-3.3-70B-Vulpecula-r1](https://huggingface.co/Sao10K/Llama-3.3-70B-Vulpecula-r1)
on a [molab](https://molab.marimo.io) notebook with an **RTX Pro 6000 (Blackwell, 96 GB)**, at 8-bit quality. It
also runs **foxfire**, a character-chat web app built to work like the big character-chat sites.

Everything ships in one file, `molab_vulpecula_chat.py`. The app's code is packed inside it, so that file is all
molab needs.

## Quick start on molab

1. Open the notebook in molab, in either of two ways:
   - Take the GitHub address of `molab_vulpecula_chat.py` and replace `https://github.com/` with
     `https://molab.marimo.io/github/`. That opens a preview; fork it to run it.
   - Or paste the GitHub address into the new-notebook menu on the [molab](https://molab.marimo.io) home page.
2. Open the notebook specs (the resources button at the top) and choose **RTX Pro 6000 (Blackwell)**. Save and
   restart.
3. Run the notebook if it hasn't run yet. In **1 · Start the model**, keep the defaults and press **Start**.
   - The first start downloads about 75 GB and loads it onto the GPU.
   - Progress is shown with speed and time left.
   - When it says **Ready**, the model is running.
4. Chat in **2 · Chat**. The app works before the model is ready, so you can make characters while it loads.
   The button at the top of the app's sidebar makes it full screen.

## Which model files, and why

| Engine | Files | Size | Notes |
|---|---|---|---|
| **llama.cpp** (default) | [bartowski Q8_0 GGUF](https://huggingface.co/bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF) | about 75 GB | Q8_0 is near-lossless and is the best quality that fits in 96 GB with a useful context. |
| **vLLM** | sh0ck0r FP8-Dynamic checkpoint | about 73 GB | Same 8-bit size class. Faster at long prompts. The first start installs vLLM 0.35.0 (a few minutes). |

- **Why not 16-bit:** full 16-bit weights are about 141 GB and do not fit on one 96 GB card.
- **Context:** 32K tokens is the default.
  - 64K also fits, because the launcher stores the cache at 8 bits above 32K.
  - If the model server runs out of GPU memory, pick a shorter context.
- **Prompt format:** the app writes the Llama 3 prompt itself. "Continue", swipes, group chats and the model's
  `<think>` reasoning work the same on both engines. Reasoning shows in a collapsible box; turn it on with
  **Think before replying** in a chat's generation settings.

## What the app can do

The layout follows the 2025–2026 Character.AI desktop site: a left sidebar with recent chats, a centred chat
column, and a chat menu on the right. It uses its own name, logo, font and wording, and copies none of
Character.AI's brand assets.

- **Characters:**
  - create, edit, duplicate and delete them;
  - set an image, tagline, description, greeting (or an AI-written greeting), definition and custom instructions;
  - make them public, unlisted or private, and like them;
  - search and browse them on the home page;
  - import and export Tavern/SillyTavern cards (JSON or PNG, V1–V3).
- **Chats:**
  - streaming replies with a stop button;
  - **swipe** between alternative replies, and **continue** a reply;
  - edit or delete messages, **rewind** to a message, or **branch** a new chat from it;
  - rate replies with a thumbs up or down and a reason;
  - **suggest a reply** for you;
  - insert `*action*` asterisks, which render as italics.
- **Memory:**
  - pin messages ("always remembered");
  - keep story notes and a scenario;
  - see a context meter showing how the model's context is used.
- **Personas** you can switch per chat.
- **Group chats** with several characters, who can keep talking to each other.
- **Chat settings:** chat history, new chat, rename, background image, chat style, and generation settings
  (temperature, top P/K, min P, repetition penalty, reply length).
- **Voice:**
  - replies can be read aloud, with voice, speed and pitch settings;
  - a **voice call** mode.
  - Both use the browser's built-in speech features, so no audio leaves your computer.
- **Backup and restore** of everything, and chat export.

## The "website URL" and molab's rules

molab's restrictions page lists *"connecting to remote proxies or otherwise exposing molab compute to outside
traffic"* as abuse, and says accounts may be banned without notice. For that reason:

- **By default**, the app runs inside the notebook output. The kernel relays the page's requests to the app server
  on 127.0.0.1, so nothing is exposed and no link is needed.
- **3 · Public link (optional)** is a switch, off by default.
  - It opens a free Cloudflare quick tunnel and prints a `https://….trycloudflare.com/?key=…` link you can open in
    any browser or on your phone.
  - **Turning it on breaks molab's rules and can get your account banned.**
  - Anyone with the full link (it contains the access key) can use your chat.
  - Turn the switch off to close it.

On your own machine there's no such limit. **Status and logs** shows the app's local address.

## Your data

- Characters and chats are saved in `foxfire-data/` next to the notebook. That covers the SQLite database,
  uploaded images, and the access key.
- molab may not keep these files between sessions. It also reclaims sandboxes that sit idle or run very long.
- To keep work, use **Export** on a character's page, the chat menu's export options, or **Backup** in the
  app's settings.

## Running it somewhere else

- **Any Linux machine with a 96 GB NVIDIA GPU:**
  ```bash
  uvx marimo edit --sandbox molab_vulpecula_chat.py
  ```
- **Only the web app**, against any OpenAI-compatible server (llama.cpp, vLLM, …):
  ```bash
  pip install -r requirements.txt
  LLM_BASE_URL=http://127.0.0.1:8000/v1 uvicorn charchat.server:app --host 127.0.0.1 --port 7860
  ```
  Then open http://127.0.0.1:7860. The other server settings are listed at the top of `charchat/server.py`.

## Settings (environment variables)

All of these are optional.

| Variable | Default | What it does |
|---|---|---|
| `HF_TOKEN` | none | Hugging Face token, if a download asks for a login. |
| `CHAT_DATA_DIR` | `foxfire-data` next to the notebook | Where characters and chats are stored. |
| `FOXFIRE_MODELS_DIR` | first disk with room among `/tmp/foxfire-models`, `~/foxfire-models`, `./foxfire-models` | Where model files are downloaded. |
| `FOXFIRE_RUNTIME_DIR` | `/tmp/foxfire-runtime` | Server binaries, logs and process files. |
| `FOXFIRE_APP_PORT` / `FOXFIRE_MODEL_PORT` | `17860` / `18080` | Local ports of the chat app and the model server. |
| `FOXFIRE_LLAMACPP_TAG` | latest release | Pins a llama.cpp release tag (`b` followed by a number). |
| `FOXFIRE_LLAMACPP_URL`, `FOXFIRE_LLAMACPP_CUDART_URL` | none | Use your own llama.cpp CUDA build instead of the GitHub release. |
| `FOXFIRE_VLLM_VERSION` | `0.35.0` | vLLM version for the vLLM engine. |
| `FOXFIRE_CLOUDFLARED_URL` | GitHub release | Where to download `cloudflared` for the public link. |
| `FOXFIRE_DEV` | off | Adds a **Test server (no GPU)** engine with canned replies, for trying the app without a GPU. |

## If something goes wrong

The notebook's **If something goes wrong** section covers the common cases:

- no GPU;
- a restarted sandbox;
- a stopped download;
- out of GPU memory;
- an app that is waiting for its server.

The **Status and logs** section shows each server's log.

## Development

```
molab_vulpecula_chat.py   the notebook (the app is embedded between the APP BUNDLE markers)
charchat/
  server.py               FastAPI app: REST API, streaming (SSE, or WebSocket behind Cloudflare), auth
  db.py                   SQLite storage: characters, personas, chats → turns → candidates (swipes)
  llm.py                  Llama 3 prompt building, OpenAI-compatible streaming client, token counting
  cards.py                character card import/export
  seed.py                 starter characters
  launcher.py             what the notebook drives: downloads, llama.cpp/vLLM servers, the tunnel, status
  widget.py               anywidget that shows the app in a notebook cell and relays its requests
  static/                 frontend (Preact + htm); dist/ is the built bundle
dev/fake_llm.py           OpenAI-compatible stand-in server with canned replies (no GPU)
tools/                    build_frontend.mjs (esbuild), build_notebook.py (embeds the app in the notebook)
tests/                    pytest: API and launcher tests (the launcher tests use stand-ins for the GPU and downloads)
docs/research/            the research behind the design: the Character.AI UI, the model, molab, llama.cpp, vLLM
```

After changing the app, rebuild the frontend and re-embed the app in the notebook:

```bash
npm install && npm run build          # charchat/static/dist/app.js and app.css
python tools/build_notebook.py        # updates the APP BUNDLE in molab_vulpecula_chat.py
python tools/build_notebook.py --check
pytest -q tests/
```

To try the whole notebook without a GPU, run it with `FOXFIRE_DEV=1` and choose **Test server (no GPU)**:

```bash
FOXFIRE_DEV=1 uvx marimo edit --sandbox molab_vulpecula_chat.py
```

## Status

- **Tested:**
  - the app and notebook end to end in a browser, with the stand-in model server;
  - the notebook running from its embedded bundle alone, as it does on molab;
  - the launcher's llama.cpp install, download progress and error paths, with fakes.
- **Not yet tested:** real model weights on a real RTX Pro 6000. The first real run on molab is the first test of
  the real llama.cpp release download, the 75 GB weights download, and GPU loading. If a step fails, its error
  and the log in **Status and logs** say what went wrong.
