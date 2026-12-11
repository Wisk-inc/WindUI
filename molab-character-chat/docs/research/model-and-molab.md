# Infra research: Sao10K/Llama-3.3-70B-Vulpecula-r1 at 8-bit on molab (RTX PRO 6000 Blackwell, sm_120)

Researched 2026-12-11, before the launcher was built. Where these notes and `charchat/launcher.py` differ, the launcher is the final word.

## How this was researched, and what the tags mean

- **Unreachable sites.** huggingface.co was blocked: WebFetch got ENOTFOUND and curl got a proxy 403. docs.marimo.io could not be fetched either. Every Hugging Face fact below comes from search-engine snapshots of HF pages and from third-party mirrors (llm-explorer, Featherless). Before relying on any of them, re-check them on molab with the code in section 1.7.
- **Package sources read directly.** PyPI was reachable, so I downloaded and read these as data:
  - vllm 0.35.0 sdist, plus the 0.9.2 and 0.10.0 sdists for history
  - llmcompressor 0.15.0
  - compressed-tensors 0.20.1
  - marimo 0.26.1
  - llama-cpp-python 0.3.38 sdist, which vendors llama.cpp at commit f5e6915c2 (late Nov 2026)
  - pycloudflared 0.3.0
  - huggingface_hub 2.7.0
- **Tags used in this file:**
  - `[SRC]`: read in package source code.
  - `[WEB]`: an official page or GitHub issue, seen through web search.
  - `[HF-snapshot]`: an HF page seen only through search results.
  - `[CALC]`: my own arithmetic.
  - `[UNVERIFIED]`: inferred, recalled, or not confirmed.

---

## 0. Decisions at a glance

1. **molab forbids public tunnels.**
   - molab's restrictions page lists "connecting to remote proxies or otherwise exposing molab compute to outside traffic" as abuse, and says "Your account may be banned without notice". The planned public tunnel URL is exactly this.
   - The compliant design keeps the UI inside the notebook: `mo.ui.chat` with a streaming generator, or an anywidget custom UI. The kernel talks to the server on 127.0.0.1.
   - A tunnel can still be built (section 6 has the mechanics), but only as a knowingly accepted risk of an account ban. See 3.6.
2. **Do not serve the original repo.** It is 62 F32 safetensors shards, about 282 GB. Serve a pre-quantized 8-bit artifact instead:
   - **Option A (most predictable):** GGUF Q8_0, `bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF`, 74.98 GB in 2 gguf-split parts. Run it with the official llama.cpp `bin-ubuntu-cuda-12.8-x64` release, whose default arch list includes `120a-real` (native sm_120). Q8_0 is close to lossless.
   - **Option B (faster prefill and batching):** FP8-Dynamic, `sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic`, an estimated 72.7 GB. Run it with vLLM 0.35.0, whose cu130 wheels include CUTLASS sm120 FP8 kernels. Its config and card could not be verified because HF was blocked.
3. **It fits in memory.** [CALC]
   - Weights: Q8_0 takes 69.8 GiB and FP8 about 67.7 GiB, on a GPU with about 95.6 GiB.
   - KV cache: 320 KiB per token at 16 bits, so a 32K context needs 10 GiB.
   - A 32K context fits comfortably. 64K is possible with an 8-bit KV cache.
4. **molab limits.**
   - 4 CPUs and 32 GiB RAM.
   - Free public preview, 12-hour maximum session, 90-minute idle shutdown.
   - Sandboxes can be reclaimed mid-session (HTTP 410) and /tmp is then lost.
   - Files over 1 GB are never persisted, so the 75 GB model has to be downloaded again in every session.
5. **Run the server as a detached child of the marimo kernel.** The kernel calls `os.setsid()` and sends signals to its whole process group on interrupt and restart. Start the server with `subprocess.Popen(..., start_new_session=True)`, and make the start cell idempotent by checking the server's health first.
6. **Prompt and samplers from the model card.**
   - Format: Llama-3-Instruct.
   - Samplers: temperature 0.75, min_p 0.1, repetition_penalty 1.1, presence_penalty 1.1.
   - Thinking: prefill the assistant turn with `<think>\n` to turn it on; leave the prefill out to turn it off.
   - Parse `<think>...</think>` in the UI rather than with the engine's reasoning parser, because the think tags are probably not single tokens.
7. **Limits of Cloudflare quick tunnels.** They are free and need no account. But they do not support SSE, allow at most 200 in-flight requests, and get a random hostname on every start. If they are used, stream to the browser over a WebSocket.

---

## 1. Model card: Sao10K/Llama-3.3-70B-Vulpecula-r1

URL: https://huggingface.co/Sao10K/Llama-3.3-70B-Vulpecula-r1 `[HF-snapshot]`

| Item | Value | Status |
|---|---|---|
| Authors | Collaboration between GradientPutri and Sao10K; card written by GradientPutri | HF-snapshot |
| What it is | "Thinking-based model, inspired by Deepseek-R1, trained through both SFT and a little bit of RL on creative writing data." About 270M tokens (210M trainable), 2 epochs | HF-snapshot |
| Base and architecture | Llama 3.3 70B Instruct. LlamaForCausalLM, 80 layers, hidden size 8192, intermediate size 28672, 64 attention heads, 8 KV heads, head_dim 128, vocab 128256, rope llama3 scaling (factor 8, original 8192), untied embeddings | Standard Llama-3.3-70B values; this repo's config.json is UNVERIFIED |
| Parameters | HF widget says "71B". Exact count for the Llama-3.3-70B shape is 70,553,706,496 | HF-snapshot / CALC |
| Tensor type | F32 (HF widget). llm-explorer reports `torch_dtype` bfloat16 in config.json | HF-snapshot / UNVERIFIED |
| Weight files | `model-00001-of-00062.safetensors` through `model-00062-of-00062.safetensors`, about 4.2 to 5 GB each, about 282 GB in total. README.md is 6.19 kB | HF-snapshot |
| License | Llama 3.3 Community License (`llama3.3`) | HF-snapshot |
| Published | 2025-03-20 | HF-snapshot |
| Context length | `max_position_embeddings` 131072, inherited from Llama 3.3. The card does not say what sequence length was used for fine-tuning. Featherless serves this model at 32768 | UNVERIFIED for this repo |

### 1.1 Prompt format: Llama-3-Instruct

The rendered example on bartowski's GGUF page:

```
<|begin_of_text|><|start_header_id|>system<|end_header_id|>

{system_prompt}<|eot_id|><|start_header_id|>user<|end_header_id|>

{prompt}<|eot_id|><|start_header_id|>assistant<|end_header_id|>

```

There is no "Cutting Knowledge Date / Today Date" header, which the official Llama 3.3 template injects into the system turn. That suggests the repo ships the plain Llama 3 template. `[HF-snapshot, inference]`

### 1.2 chat_template (likely, NOT verified)

This is probably the original Llama-3-Instruct template:

```jinja
{% set loop_messages = messages %}{% for message in loop_messages %}{% set content = '<|start_header_id|>' + message['role'] + '<|end_header_id|>\n\n'+ message['content'] | trim + '<|eot_id|>' %}{% if loop.index0 == 0 %}{% set content = bos_token + content %}{% endif %}{{ content }}{% endfor %}{% if add_generation_prompt %}{{ '<|start_header_id|>assistant<|end_header_id|>\n\n' }}{% endif %}
```

Caveat: `| trim` strips whitespace from every message. A prefilled assistant message of `"<think>\n"` is therefore rendered as `"<think>"` whenever the template renders that message. To get exact control, build the prompt string yourself (section 1.3, method c).

### 1.3 Thinking (reasoning) usage

Quotes from the card `[HF-snapshot]`:
- "Prefill, or begin assistant replies with `<think>\n` to activate thinking mode, or not"
- The model "works well without thinking".

How to use it:
- **Thinking on.** The prompt ends with `<|start_header_id|>assistant<|end_header_id|>\n\n<think>\n`. The model writes its reasoning, then `</think>`, then the reply, then `<|eot_id|>`.
- **Thinking off.** Do not prefill anything.
- **Known quirk.** A discussion on the repo is titled "Character's thoughts inside <think> tags instead of LLM's reflection": the thinking sometimes turns into in-character thoughts. `[HF-snapshot]`
- **Multi-turn history.** Dropping earlier turns' `<think>...</think>` blocks from the history follows the DeepSeek-R1 convention. The card does not say to do this. `[UNVERIFIED recommendation]`

Are the think tags single tokens? Probably not.
- Llama 3 has no `<think>` special token; its reserved tokens are named `<|reserved_special_token_N|>`. No added think tokens were found. `[UNVERIFIED]`
- vLLM's `--reasoning-parser deepseek_r1` needs `<think>` and `</think>` to be single vocab tokens. If they are not, vLLM raises "reasoning parser could not locate think start/end tokens" at startup. `[SRC vllm/reasoning/basic_parsers.py, deepseek_r1_reasoning_parser.py]`
- So do not use engine reasoning parsers. In vLLM, run without a reasoning parser. In llama.cpp, use `--reasoning-format none`. Then split the raw text stream on `</think>` in the UI or its backend.

Three ways to send the prefill:
- **(a) vLLM chat API.** Make the last message `{"role":"assistant","content":"<think>\n"}` and send `"continue_final_message": true, "add_generation_prompt": false`. Those two flags cannot both be true. `[SRC vllm protocol]` The `| trim` caveat from 1.2 applies.
- **(b) llama.cpp chat API.** Send a trailing assistant message. `--prefill-assistant` is on by default, so that message is continued rather than closed. `[SRC llama.cpp server README]`
- **(c) Raw completions, the most exact method.** Send a hand-built prompt to vLLM `/v1/completions` or llama.cpp `/completion`. Leave out `<|begin_of_text|>`, because both engines add the BOS token themselves:
  - vLLM: `add_special_tokens` defaults to true for completions.
  - llama.cpp: `add_bos` comes from the GGUF metadata.
  - `[UNVERIFIED in source for these exact versions; long-standing behavior]`

### 1.4 Samplers

**From the card** `[HF-snapshot]`:
- temperature 0.75
- min_p 0.1
- repetition_penalty 1.1
- presence_penalty 1.1
- No top_p or top_k is given, so disable them: top_p 1.0, top_k -1 in vLLM, `--top-k 0` in llama.cpp.

**Community alternative** (discussion #4): min_p 0.018 to 0.025 with temperature 0.86. `[HF-snapshot]`

**How vLLM applies the penalties** `[SRC vllm/model_executor/layers/utils.py apply_penalties]`:
- repetition_penalty is multiplicative (HF-style) and applies to prompt and output tokens.
- presence_penalty and frequency_penalty follow the OpenAI definition. They subtract from the logits and count only output tokens.

**How llama.cpp applies them** `[SRC llama.cpp server README @f5e6915c2]`:
- Penalties look at the last `repeat_last_n` tokens (default 64) of the context.
- The default sampler order is `penalties;dry;top_n_sigma;top_k;typ_p;top_p;min_p;xtc;temperature`, so min_p runs before temperature.
- vLLM applies min_p after temperature scaling. `[UNVERIFIED]` With a temperature below 1 the difference is small.

**llama-server's defaults do not match the card.** They are temp 0.80, min_p 0.05, repeat_penalty 1.00 and presence_penalty 0.00 `[SRC]`. Either pass the card values as flags or send them with every request.

**vLLM defaults.** Use `--generation-config vllm --override-generation-config '{...}'` (section 4.6). The UI should also send explicit values with every request.

### 1.5 System prompt

No recommended system prompt was found on the card. The card says the system prompt "matters more" than samplers. `[HF-snapshot, wording UNVERIFIED]` The UI should offer an editable system-prompt field.

### 1.6 Special tokens and generation_config

All of these are `[UNVERIFIED]` and inferred from the Llama 3.3 standard:
- **bos:** `<|begin_of_text|>` = 128000.
- **eos:** the tokenizer's eos is probably `<|eot_id|>` = 128009. generation_config.json probably has `eos_token_id: [128001, 128008, 128009]`, i.e. `<|end_of_text|>`, `<|eom_id|>`, `<|eot_id|>`. This was inferred from the config.json of `Delta-Vector/Austral-70B-Preview`, whose `_name_or_path` is Vulpecula.
- **Sampling defaults:** generation_config.json probably holds Llama's defaults of temperature 0.6, top_p 0.9 and do_sample true. Do not inherit those; see 4.6.
- **How each engine stops:**
  - vLLM reads the eos ids from generation_config.json even with `--generation-config vllm`. `try_get_generation_config()` is used for special tokens in both the "auto" and "vllm" modes. `[SRC vllm/config/model.py, sampling_params.py]`
  - llama.cpp treats the Llama-3 end-of-generation tokens (eot/eom/end_of_text) as stop tokens.

### 1.7 Runtime verification (run on molab, where HF is reachable)

```python
import json
from huggingface_hub import hf_hub_download
repo = "Sao10K/Llama-3.3-70B-Vulpecula-r1"
for f in ["config.json", "generation_config.json", "tokenizer_config.json"]:
    d = json.load(open(hf_hub_download(repo, f)))
    if f == "tokenizer_config.json":
        print(d.get("bos_token"), d.get("eos_token"))
        print(d.get("chat_template"))
    else:
        print(f, {k: d.get(k) for k in ("torch_dtype", "max_position_embeddings", "eos_token_id",
                                         "bos_token_id", "temperature", "top_p")})
```

- **Token check without transformers:** `tokenizers.Tokenizer.from_file(hf_hub_download(repo, "tokenizer.json")).encode("<think>\n</think>").tokens`
- **Checks against a running server:**
  - llama-server: `GET /props` shows the embedded `chat_template`, and `POST /tokenize` shows tokenization.
  - vLLM: `POST /tokenize`.
- **For the FP8 repo,** check `config.json["quantization_config"]` and the total size of the safetensors files (section 2.2).

---

## 2. Quantized variants

The HF model tree shows "Quantizations: 11 models". `[HF-snapshot]`

| Repo | Format | 8-bit files | Size | Notes |
|---|---|---|---|---|
| `bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF` | GGUF with imatrix, made with llama.cpp b4925 | Folder `Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0/`, files `Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0-00001-of-00002.gguf` and `Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0-00002-of-00002.gguf` | 74.98 GB total | gguf-split format: point llama.cpp at part 00001. Folder and file pattern follow bartowski's convention; the size of each part is UNVERIFIED |
| `mradermacher/Llama-3.3-70B-Vulpecula-r1-GGUF` | GGUF, static | `Llama-3.3-70B-Vulpecula-r1.Q8_0.gguf.part1of2`, `Llama-3.3-70B-Vulpecula-r1.Q8_0.gguf.part2of2` (about 37.6 GB each) | 75.1 GB | These are raw byte splits and must be joined: `cat *.part1of2 *.part2of2 > x.gguf`, which needs about 2x the disk unless you stream the join. Names follow mradermacher's pattern, UNVERIFIED |
| `mradermacher/Llama-3.3-70B-Vulpecula-r1-i1-GGUF` | GGUF with imatrix | No Q8_0; the largest is Q6_K (split) | Q4_K_M 42.6 GB, IQ1_S 15.4 GB | Not 8-bit |
| `DevQuasar/Sao10K.Llama-3.3-70B-Vulpecula-r1-GGUF` | GGUF | Unknown | Unknown | Could not get the file list |
| `sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic` | compressed-tensors FP8 (W8A8: per-channel weights, dynamic per-token activations) | safetensors shards, names unknown | Estimated 72.7 GB with BF16 embed/lm_head, or 76.9 GB if those stayed F32 `[CALC]` | Card and config not retrievable. The same uploader's other FP8 cards say: llmcompressor FP8_DYNAMIC, RTN, all Linear layers except lm_head, compressed-tensors format |
| `Firworks/Llama-3.3-70B-Vulpecula-r1-nvfp4` | NVFP4 | n/a | About 37 to 40 GB, estimated | 4-bit, lower quality. A fallback only |
| `narpas/Llama-3.3-70B-Vulpecula-r1-6.0bpw-h8-exl2` | EXL2 6.0 bpw | n/a | n/a | Not 8-bit |
| `zerofata/Llama-3.3-70B-Vulpecula-r1-4.5bpw-hb6-exl2` | EXL2 4.5 bpw | n/a | n/a | |
| `Marcal91/Sao10K_Llama-3.3-70B-Vulpecula-r1_EXL3-4.0bpw-H6` | EXL3 4.0 bpw | n/a | n/a | |
| `lmganon123/Llama-3.3-70B-Vulpecula-r1-exl3-2.4bpw` | EXL3 2.4 bpw | n/a | n/a | |
| `Wwayu/Llama-3.3-70B-Vulpecula-r1-mlx-6Bit` | MLX (Apple) | n/a | n/a | Not usable on CUDA |
| `ddh0/imatrices` | imatrix data | `Llama-3.3-70B-Vulpecula-r1-ddh0_v2-imatrix.gguf` | n/a | For making your own quants |

Formats I did not find: AWQ, GPTQ, INT8 W8A8, EXL2 or EXL3 at 8.0 bpw, and any official FP8 from Sao10K. INT8 W8A8 would not help here anyway: vLLM's CUTLASS path has no INT8 kernel on SM120 (the source says `nullptr /* int8 not supported on SM120 */`). `[SRC csrc/quantization/w8a8/cutlass/c3x/scaled_mm_c3x_sm120.cu]`

### 2.1 Downloading

Notes `[SRC huggingface_hub 2.7.0]`:
- The CLI is `hf`. Its download command is `hf download REPO [FILES] --include --exclude --local-dir --max-workers`.
- `HF_HUB_ENABLE_HF_TRANSFER` is deprecated. Set `HF_XET_HIGH_PERFORMANCE=1` instead; it needs `hf-xet` 1.8.0 or later (latest is 1.8.2).

```bash
pip install -U "huggingface_hub[hf_xet]"
export HF_XET_HIGH_PERFORMANCE=1
# Option A: GGUF Q8_0
hf download bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF \
  --include "Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0/*" --local-dir /models/vulpecula-gguf
# Option B: FP8-Dynamic
hf download sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic --local-dir /models/vulpecula-fp8
```

The Python equivalent:

```python
from huggingface_hub import snapshot_download
snapshot_download(
    "bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF",
    allow_patterns=["Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0/*"],
    local_dir="/models/vulpecula-gguf",
    max_workers=8,
)
```

- With `local_dir`, files are written straight into that directory, not into the HF cache too, so there is no double storage. `[UNVERIFIED detail]`
- Run `df -h` first and pick a filesystem with at least 80 GB free (section 3.3).
- Download speed on molab and CoreWeave is unknown: about 2.5 minutes at 500 MB/s, 12.5 minutes at 100 MB/s.

### 2.2 Expected FP8-Dynamic `quantization_config` (check it in config.json)

Basis: the compressed-tensors 0.20.1 `FP8_DYNAMIC` preset `[SRC compressed_tensors/quantization/quant_scheme.py]` plus the uploader's other cards. The values in this file are `[UNVERIFIED]`:

```json
"quantization_config": {
  "quant_method": "compressed-tensors",
  "format": "float-quantized",
  "quantization_status": "compressed",
  "ignore": ["lm_head"],
  "config_groups": {"group_0": {
    "targets": ["Linear"],
    "weights": {"num_bits": 8, "type": "float", "strategy": "channel", "symmetric": true, "dynamic": false},
    "input_activations": {"num_bits": 8, "type": "float", "strategy": "token", "symmetric": true, "dynamic": true}
  }}
}
```

- `"format": "float-quantized"` corresponds to `CompressionFormat.float_quantized` in compressed-tensors. `[SRC]`
- vLLM's compressed-tensors W8A8Fp8 scheme needs compute capability 89 or higher, so sm_120 is fine. `[SRC]`
- If the strategy turns out to be `"block"` (FP8_BLOCK, 128x128 weights), vLLM still has a CUTLASS sm120 blockwise kernel. Older releases had block-FP8 bugs on SM120 (section 4.4).

### 2.3 Size and memory math [CALC]

**Parameter count (Llama-3.3-70B shape):**
- Linear layers: 855,638,016 per layer, times 80 layers = 68,451,041,280.
- `embed_tokens` and `lm_head`: 1,050,673,152 each.
- Norms: 1,318,912.
- Total: 70,553,706,496.

**Weight sizes:**

| Format | Bytes | GiB | Notes |
|---|---|---|---|
| Q8_0 (8.5 bits per weight: 34 bytes per 32 weights) | 74.96e9 | 69.8 | bartowski lists 74.98 GB |
| FP8_DYNAMIC, embed and lm_head in BF16 | 68.45e9 + 4.20e9 = 72.65e9 | 67.7 | |
| FP8_DYNAMIC, embed and lm_head left in F32 | 76.86e9 | 71.6 on disk | llmcompressor keeps the source dtype for unquantized tensors `[SRC llmcompressor model_free/lifecycle.py]`. vLLM downcasts float32 configs to bf16 when loading (`# Downcast for float32 models`), so VRAM use is still about 67.7 GiB `[SRC vllm/config/model.py]` |
| BF16, unquantized | 141.1e9 | 131.4 | Does not fit on 96 GB |

**KV cache per token:** 2 x 80 layers x 8 KV heads x 128 x 2 bytes = 327,680 B = 320 KiB at f16/bf16. An 8-bit KV cache needs 160 KiB per token (q8_0 is about 170 KiB with its scales).

| Context | 16-bit KV |
|---|---|
| 8K | 2.5 GiB |
| 32K | 10 GiB |
| 64K | 20 GiB |
| 128K | 40 GiB |

**GPU:** the RTX PRO 6000 Blackwell reports about 97,887 MiB (95.6 GiB). `[UNVERIFIED on molab]`

**Budgets:**
- **vLLM with FP8.** At `--gpu-memory-utilization 0.92` the budget is about 88.0 GiB. Subtract 67.7 GiB of weights and about 3 to 4 GiB for activations and CUDA graphs. That leaves about 16 to 17 GiB of KV cache: about 52K tokens at bf16, or about 105K with `--kv-cache-dtype fp8`.
- **llama.cpp with Q8_0.**
  - 32K context with f16 KV: 69.8 + 10 + 1 to 2 GiB of compute buffers = about 81 to 82 GiB. Fits.
  - 64K context with f16 KV: about 91 to 92 GiB. Tight.
  - 64K context with `-ctk q8_0 -ctv q8_0`: about 81 GiB. Fits.

### 2.4 Quantizing yourself (not recommended on molab)

Every route below starts from the 282 GB F32 repo. That means downloading it in every molab session, and molab's disk quota is unknown.

**vLLM 0.35.0 online quantization** `[SRC]`:
- The command is `vllm serve Sao10K/Llama-3.3-70B-Vulpecula-r1 --quantization fp8_per_channel`. Its help text says: "Per-output-channel weight scale + dynamic per-token activation. Same shape as llmcompressor's FP8_DYNAMIC recipe."
- The other online options are `fp8_per_tensor`, `fp8_per_block`, `int8_per_channel_weight_only`, `nvfp4_per_token`, `nvfp4_weight_only`, `mxfp8`, `mxfp4_hadamard32` and `lut_b_moe`. Advanced settings go in `--quantization-config '<json>'`. Docs: https://docs.vllm.ai/en/stable/features/quantization/online/
- Online quantization creates the weights on the `meta` device and materializes them layer by layer (`OnlineLinearBase`: "Loads fp16/bf16 checkpoint weights onto meta device and materializes them just-in-time"). Peak GPU memory is therefore about the quantized model plus one layer, not the BF16 model. F32 inputs are converted while loading: `loaded_weight.to(param.device, layer.params_dtype)`. Sources: `vllm/model_executor/layers/quantization/online/fp8.py`, `online/loading.py`, `model_loader/reload/layerwise.py`.
- The old `--quantization fp8` flag no longer quantizes online. With a BF16 or F32 checkpoint, 0.35.0 raises: "The `fp8` quantization method no longer supports online quantization. Please use `--quantization fp8_per_tensor` instead." `[SRC quantization/fp8.py]`
- Older versions allocated the whole BF16 model on the GPU before converting it. That is 141 GB, so it ran out of memory on 96 GB. vLLM PR #68171 describes this old behavior. `[WEB]`

**llm-compressor `model_free_ptq`, run offline on a machine with at least 360 GB of disk:**

```python
from llmcompressor import model_free_ptq          # llmcompressor 0.15.0
model_free_ptq(
    model_stub="Sao10K/Llama-3.3-70B-Vulpecula-r1",
    save_directory="Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic",
    scheme="FP8_DYNAMIC",                         # or "FP8_BLOCK"
    ignore=["lm_head", "re:.*embed_tokens"],
    max_workers=2,
    device="cuda:0",
)
```

Notes on this call `[SRC llmcompressor 0.15.0, compressed-tensors 0.20.1]`:
- **Full signature:** `model_free_ptq(model_stub, save_directory, scheme=None, config=None, ignore=(), max_workers="auto", device=None, converter=None)`.
- **Dependencies:** Python 3.11 or later; torch 2.10.0 to 2.14.1; transformers 5.15.0 to 5.21.0; `compressed-tensors==0.20.1`. That compressed-tensors pin is the same one vLLM 0.35.0 uses.
- **Schemes:** it only handles data-free schemes. Activations must be dynamic; otherwise it fails with "Model Free PTQ cannot calibrate activations. Please use `oneshot`".
  - FP8_DYNAMIC means channel-wise weights and dynamic per-token activations.
  - FP8_BLOCK means 128x128 weight blocks and dynamic per-group-128 activations.
- **Why the `ignore` list is needed:** the default target is "Linear", and with "Linear" in the targets, every `*.weight` tensor is quantized unless its module name ends in "norm". That includes `model.embed_tokens` and `lm_head`, so ignore them explicitly. The pattern above is the one llmcompressor's own HIGGS README uses. `[SRC compressed_tensors/utils/match.py match_quantizable_tensors]`
- **Download behavior:** given an HF repo id, it first downloads every file in the repo into the HF cache (282 GB). It then converts shard by shard and writes `quantization_config` and the safetensors index.
- **Workers:** `max_workers="auto"` is sized from GPU memory and ignores host RAM.

---

## 3. molab (molab.marimo.io)

### 3.1 GPU, selection, pricing and limits `[WEB]`

- **GPU launch:** the blog post "molab, now with GPUs!" (https://marimo.io/blog/reintroducing-molab), 2026-06-01. molab is in public preview and runs on CoreWeave.
- **GPU:** NVIDIA RTX PRO 6000 Blackwell, 96 GB, quoted as "125 TFLOPS". It is opt-in.
- **How to select it:** click the resources ("notebook specs") button in the notebook header, choose GPUs, pick "RTX Pro 6000 (Blackwell)", then save and restart. The header then shows "4 CPU · 32 GiB". Source: NVIDIA's CUDA-X deployment docs page for molab, docs.nvidia.com/datascience/deployment/latest/platforms/molab/ (path as seen in search, not fetched).
- **CPU and RAM:** 4 CPUs and 32 GiB RAM, for both default and GPU sessions.
- **Pricing:** free "as long as resources are not oversubscribed". No paid tier was found.
- **Session limits:** 12-hour maximum session and 90-minute idle shutdown. Whether "idle" is measured by activity in the notebook UI is `[UNVERIFIED]`.

### 3.2 Reliability, drivers and toolkit: known issues

All are in github.com/marimo-team/marimo/issues. `[WEB]`

**Sandbox reclaims and resets:**
- #11058: GPU sandboxes reclaimed after 15 to 45 minutes with "410 Gone", and /tmp is lost.
- #10428: container resets every few minutes.
- #11503: CPU sandboxes killed. A maintainer wrote "we are intentionally killing your sandboxes" (terms-of-service enforcement). Closed 2026-10-27. PR #11505 only improved the error message.
- The third-party wanzabigail/molab-qwen blames 410s on container OOM kills, so keep host RAM well under 32 GiB.

**Drivers (#11453, about late October 2026):**
- Hosts run either driver 580.178.04 (CUDA 13.0) or 595.71.05 (CUDA 13.2).
- The 595 hosts measured about 33% lower L2 bandwidth. Workaround: check with `nvidia-smi --query-gpu=driver_version --format=csv,noheader` and restart until you land on 580.

**CUDA toolkit:**
- #10928: the preinstalled toolkit is CUDA 13.0.
- #10929: nvcc is installed but not on PATH (reported fixed later).
- #11126: `nvidia-cuda-cccl` and `ninja` are missing. This matters for anything that JIT-compiles, such as FlashInfer, Triton extensions, or building llama.cpp.
- #11383 (2026-10-21, marimo 0.25.1): `nvidia-cutlass-dsl-libs-core` is missing. Maintainers say environment management is on the roadmap.

**Preinstalled packages:**
- The base image has a JAX CUDA 13 plugin, plus torch, numpy and polars.
- Whether vLLM is preinstalled is `[UNVERIFIED]`. A third-party PR (jakemaly/tutor #31) mentions "Molab's vLLM 0.26".
- One community data point: ODtian/workflow-studio ran vLLM 0.32.0 with an FP8 Qwen 27B model on a molab RTX PRO 6000 at 32768 context.

### 3.3 Sandbox environment

- **Isolation:** gVisor sandbox using cgroup v1. marimo's source has the comment "cgroup v1 paths (used in molab's gVisor sandbox today)", and reads the env var `MARIMO_KERNEL_MEMORY_LIMIT_MIB`. `[SRC marimo/_session/kernel_exit.py]`
- **Paths and env:** working directory `/marimo`, interpreter `/tmp/uv-venv/bin/python`, env var `MARIMO_MANAGE_SCRIPT_METADATA` set, hostname is the pod name, and `.env` survives teardown. Source: dartbrains-tools PR #12. `[WEB/UNVERIFIED]`
- **Python version:** unknown. Check `sys.version`. It matters because llama-cpp-python wheels need Python 3.10 to 3.12 and vLLM needs 3.11 to 3.14.
- **OS:** Debian 13 was reported in a CPU sandbox (#11503), which would mean glibc 2.41. Not verified for the GPU image; check `ldd --version`.
- **Disk:** CoreWeave's docs say the root filesystem is node-local ephemeral storage with no reserved per-sandbox share, so `df` shows the node's filesystem. The molab quota is unknown. Check `df -h /marimo /tmp ~` before downloading 75 GB.
- **Outbound internet:** available (HF, GitHub, PyPI).
- **Inbound access:** none, and no port forwarding. marimo's `ProxyMiddleware` is used only for LSP; there is no general port proxy. `[SRC]` A browser cannot reach a port on the sandbox.

### 3.4 Storage persistence `[WEB]`

Source: https://marimo.io/pages/molab/storage. This applies to notebooks created after 2026-08-26.
- Only source files and files under 1 GB that were created or uploaded through the file browser persist. Larger files are not saved at teardown.
- Remote storage is available through the Files sidebar, with OAuth: Google Drive, S3, GCS, Azure, CoreWeave, HF and GitHub.
- Consequence: re-download the model in every session, and re-download it after any 410 reclaim.

### 3.5 Packages

- **How packages are managed:** a Packages panel, automatic install on import, and a PEP 723 script header managed through uv (sandbox mode). "%pip magic doesn't work." `[WEB]`
- **Recommendation:** install the inference server into its own venv from a subprocess, so the kernel's torch stays untouched. Whether a `uv` binary is on PATH is `[UNVERIFIED]`; if it is not, run `python -m pip install uv`. Example commands are in 4.1.
- **Example PEP 723 header for the notebook:**

```python
# /// script
# requires-python = ">=3.11"
# dependencies = ["marimo", "httpx", "huggingface_hub[hf_xet]>=2.7"]
# ///
```

### 3.6 Restrictions (critical) `[WEB]`

Sources: https://molab.marimo.io/pages/molab/restrictions, also at https://marimo.io/pages/molab/restrictions. Quotes as seen in search results:
- Listed as abuse: "connecting to remote proxies or otherwise exposing molab compute to outside traffic". "Your account may be banned without notice".
- "remote control such as by SSH or ... non-interactive jobs" can get notebooks terminated without warning.
- "molab is designed for interactive computation in the marimo notebook."
- Also prohibited: crypto mining, reselling compute, and circumventing enforcement. Some countries are barred. Appeals have a 14-day window.

Other people's kits:
- Community kits that tunnel do exist. For example, wanzabigail/molab-qwen uses ngrok and pinggy, a GitHub Action that keeps the notebook alive with headless Chromium, and llama.cpp built from source. They violate the rules above.
- Hanzamas/hermes-qwen-molab's README explicitly says not to tunnel.

### 3.7 Opening notebooks `[WEB]`

- **Preview from GitHub:** take a public GitHub file URL and replace `https://github.com/` with `https://molab.marimo.io/github/`. Example: `https://molab.marimo.io/github/<owner>/<repo>/blob/main/<notebook>.py`. Append `/wasm` to run it in WASM.
- **Synced notebook:** on the molab home page, the new-notebook dropdown accepts a pasted GitHub URL and creates a synced single-file notebook.
- **Other entry points:** a bookmarklet and an "Open in molab" badge. The exact badge image URL is unverified.
- **Running:** fork from the preview to run it.
- **Visibility:** notebooks are public but not discoverable by default.

### 3.8 Child processes inside marimo 0.26.1 `[SRC]`

- **Process group:** the kernel calls `os.setsid()`, so it leads its own process group (`marimo/_runtime/runtime.py`).
- **Interrupt:** `interrupt_kernel_process` calls `os.killpg(pid, SIGINT)`, so every child in the kernel's group gets SIGINT (`marimo/_utils/subprocess.py`).
- **Kernel close:** SIGTERM first, then `os.killpg(pgid, SIGKILL)` after 5 seconds. If the marimo server dies, `parent_poller.py` SIGKILLs the group.
- **Consequence:** a server started with `start_new_session=True` survives interrupts and kernel restarts, but is left orphaned. So:
  - check health before starting, to avoid starting a second copy;
  - keep the PID in a file;
  - provide a Stop button that calls `os.killpg(pid, SIGTERM)`.

```python
import os, subprocess, urllib.request
def healthy(url="http://127.0.0.1:8080/health"):
    try:
        return urllib.request.urlopen(url, timeout=2).status == 200
    except Exception:
        return False

if not healthy():
    log = open("/tmp/llm-server.log", "ab")
    proc = subprocess.Popen(cmd, start_new_session=True, stdout=log, stderr=subprocess.STDOUT)
    open("/tmp/llm-server.pid", "w").write(str(proc.pid))
```

Health endpoints:
- llama-server: `GET /health` returns 503 while the model loads and 200 once ready.
- vLLM: `GET /health` returns 200 once the server is up; `GET /v1/models` also works.

### 3.9 In-notebook UI options (allowed on molab)

- **`mo.ui.chat(fn)`:** `fn` can be a sync or async generator that yields text chunks, which gives streaming. It also supports reasoning parts in the style of Vercel AI SDK chunks. `[SRC marimo 0.26.1 chat plugin]`
- **anywidget:** marimo supports anywidget models, including custom messages in both directions (the "custom" method in `marimo/_plugins/ui/_impl/comm.py`). `[SRC]` That allows a fully custom HTML/JS chat UI rendered inside the notebook, with Python forwarding tokens from the local server.
- **How traffic flows:** in both cases the browser talks only to the marimo kernel, and the kernel calls `http://127.0.0.1:<port>` with httpx. That consumes SSE locally and avoids any tunnel.

---

## 4. vLLM on sm_120 (RTX PRO 6000 Blackwell)

### 4.1 Versions, CUDA and wheels

| vLLM | Released | CUDA in the PyPI wheel | Notes |
|---|---|---|---|
| **0.35.0** | 2026-12-08 | cu130 | Latest. See details below |
| 0.34.0 | 2026-11-16 | cu130 | |
| 0.33.0 | 2026-11-02 | cu130 | Docs: "vLLM 0.33.0 publishes only CUDA 13.0 (cu130) binaries." |
| 0.32.0 | 2026-10-18 | cu129 | Docs: "the last release with CUDA 12.9 binaries" |
| 0.9.2 / 0.10.0 | 2025 | cu128 | `CUDA_SUPPORTED_ARCHS` already included 12.0 `[SRC CMakeLists.txt]` |

vLLM 0.35.0 details:
- Wheel: `vllm-0.35.0-cp38-abi3-manylinux_2_28_x86_64.whl`, 204 MB.
- Needs Python 3.11 to 3.14.
- Pins: `torch==2.14.0`, `transformers>=5.16.1,<5.26`, `compressed-tensors==0.20.1`, `flashinfer-python==0.7.6.post1`, `nvidia-cutlass-dsl[cu13]==4.8.0`, plus fastsafetensors.
- Per-version wheel variants: https://wheels.vllm.ai/0.35.0/

Other facts:
- **Docs:** "vLLM contains pre-compiled C++ and CUDA (13.0) binaries." Later releases "need an NVIDIA driver that supports CUDA 13". `[SRC docs/getting_started/installation/gpu.cuda.inc.md]`
- **Nightly builds:** https://wheels.vllm.ai/nightly, defaulting to cu132 (`VLLM_MAIN_CUDA_VERSION` defaults to "13.2" in `vllm/envs.py`).
- **torch 2.14.0:** the default PyPI wheel is built against CUDA 13.0.3 (cuda-toolkit 13.0.3, nvidia-cudnn-cu13, nccl-cu13). The cp312 x86_64 wheel is 528 MB.
- **Driver:** molab's drivers (580.178.04 and 595.71.05) both support CUDA 13, so cu130 wheels work.

Install commands `[SRC docs]`:

```bash
uv pip install vllm==0.35.0 --torch-backend=auto
vllm download-kernels
# pip alternative:
pip install vllm==0.35.0 --extra-index-url https://download.pytorch.org/whl/cu130
```

`vllm download-kernels` installs FlashInfer's precompiled kernels: `python -m flashinfer download-kernels` (flashinfer-jit-cache), or `install-cubin-wheel` (flashinfer-cubin). That avoids JIT compilation at startup, which would need nvcc and ninja, both of which have been problematic on molab. `[SRC vllm/entrypoints/cli/download_kernels.py]`

Isolated venv on molab. `[UNVERIFIED on molab]` The total download, with the CUDA 13 libraries, is several GB:

```bash
uv venv /tmp/vllm-env --python 3.12
uv pip install --python /tmp/vllm-env/bin/python "vllm==0.35.0" --torch-backend=cu130
/tmp/vllm-env/bin/vllm download-kernels
```

### 4.2 FP8 GEMM on sm_120 `[SRC]`

**Which kernels are built:**
- CMake builds `scaled_mm_c3x_sm120.cu`, `c3x/scaled_mm_sm120_fp8.cu` and `c3x/scaled_mm_blockwise_sm120_fp8.cu`.
- Target archs are "12.0f", or "12.0a;12.1a" on older toolkits, with `-DENABLE_SCALED_MM_SM120=1`.

**Capability checks and dispatch** (in `csrc/quantization/w8a8/cutlass/scaled_mm_entry.cu`):
- `cutlass_scaled_mm_supports_fp8`: capability 90 or higher needs CUDA 12.0 or later.
- `cutlass_scaled_mm_supports_block_fp8`: capability 100 or higher needs CUDA 12.8 or later.
- Dispatch: `if (version_num >= 120) cutlass_scaled_mm_sm120(...)`.

**What SM120 supports:**
- `dispatch_scaled_mm(..., cutlass_scaled_mm_sm120_fp8, nullptr /* int8 not supported on SM120 */, cutlass_scaled_mm_blockwise_sm120_fp8)`.
- So it supports per-tensor, per-channel and per-token FP8, and 128x128 blockwise FP8, but not INT8.
- A comment in the blockwise source notes that RTX PRO 6000 (GB202) has 96 to 128 MiB of L2.

**Kernel selection order** (`vllm/model_executor/kernels/linear/__init__.py`, CUDA):
- FP8: FlashInferFP8ScaledMM (per-tensor only, capability 100 or higher), then CutlassFP8ScaledMM, B12xTensorFP8, PerTensorTorch, ChannelWiseTorch, Marlin, Humming.
- Block FP8: FlashInferFp8DeepGEMMDynamicBlockScaled, then DeepGemmFp8BlockScaledMM, CutlassFp8BlockScaledMM, B12x, Marlin, Humming, Triton, BlockWiseTorch.

**Result:** an FP8_DYNAMIC checkpoint (per-channel weights, dynamic per-token activations) runs on the CUTLASS sm120 FP8 kernel.

### 4.3 Attention on sm_120 `[SRC]`

- **Backend order:** for non-MLA models on compute capability major 12, the priority is FLASH_ATTN, FLASHINFER, TRITON_ATTN, FLEX_ATTENTION, TURBOQUANT (`vllm/platforms/cuda.py _get_backend_priorities`).
- **FlashAttention version:** FA3 is used on sm90 and FA4 on sm10x. Everything else, including sm_120, uses FA2 (`vllm/v1/attention/backends/fa_utils.py`).
- **FP8 KV cache:** `flash_attn_supports_kv_cache_dtype` is false on sm120, so `--kv-cache-dtype fp8` falls through to FlashInfer. FlashInfer supports compute capability 8.0 to 12.1 and fp8/fp8_e4m3/fp8_e5m2 KV.
- **b12x:** ships with flashinfer-python 0.7.2 and later and targets SM120/121. It is optional and newer:
  - `--attention-backend b12x`.
  - `--linear-backend b12x` handles per-tensor FP8, 128x128 block FP8, MXFP8, NVFP4, MXFP4, IQ2, and ModelOpt-packed Q8_0.

### 4.4 Known SM120 issues (historical; most concern block FP8) `[WEB]`

- **vllm-project/vllm #47436 (v0.24.0):** SM120 block-FP8 failed in DeepGEMM with "Unknown SF transformation". The workaround was to disable DeepGEMM (env `VLLM_USE_DEEP_GEMM=0`; whether that name still applies in 0.35 is UNVERIFIED).
- **#47990:** SM120 block FP8 required N to be a multiple of 128.
- **#47818 / PR #47988:** related SM120 block-FP8 fix.
- **#32109:** an older build had no compiled `cutlass_scaled_mm` for capability 120.
- **Takeaway:** prefer per-channel FP8_DYNAMIC checkpoints and avoid INT8 W8A8. Whether every one of these is fixed in 0.35.0 is UNVERIFIED.
- **GGUF:** vLLM 0.35.0 has no built-in GGUF quantization method; the `extra-quant` extra pulls in `vllm-gguf-plugin`. `[SRC]` Serve GGUF with llama.cpp instead.

### 4.5 Settings relevant to this model `[SRC]`

- **Generation config:**
  - `generation_config` defaults to "auto". With "vllm", the model's sampling defaults are ignored.
  - `override_generation_config` "Overrides or sets generation config ... If used with `--generation-config auto`, the override parameters will be merged with the default config from the model. If used with `--generation-config vllm`, only the override parameters are used."
  - Allowed override keys: repetition_penalty, presence_penalty, frequency_penalty, temperature, top_k, top_p, min_p, max_new_tokens, skip_special_tokens.
- **Server defaults** (`vllm/entrypoints/common/cli_args.py`): host defaults to None (all interfaces), so pass `--host 127.0.0.1`. Port defaults to 8000. `--api-key` accepts a list.
- **dtype:** float32 checkpoints are downcast to the platform's preferred dtype (bf16). Passing `--dtype bfloat16` makes this explicit.
- **Weight loading** (`vllm/config/load.py`):
  - `--safetensors-load-strategy` is lazy/mmap (default), eager, or prefetch.
  - Load formats include fastsafetensors, instanttensor and ipc_cache.
  - How mmap'd 70+ GiB loads behave in gVisor with 32 GiB RAM is UNVERIFIED. Start with the default and watch RSS and the sandbox's memory.
- **Reasoning parser:** not recommended; see 1.3.

### 4.6 Recommended command (Option B, FP8-Dynamic)

```bash
/tmp/vllm-env/bin/vllm serve /models/vulpecula-fp8 \
  --served-model-name vulpecula \
  --host 127.0.0.1 --port 8000 \
  --dtype bfloat16 \
  --max-model-len 32768 \
  --gpu-memory-utilization 0.92 \
  --max-num-seqs 8 \
  --generation-config vllm \
  --override-generation-config '{"temperature":0.75,"min_p":0.1,"repetition_penalty":1.1,"presence_penalty":1.1}' \
  --api-key "$VLLM_API_KEY"
# Optional: --kv-cache-dtype fp8  (attention then uses FlashInfer; doubles KV capacity)
# Optional: raise --max-model-len to 65536 together with --kv-cache-dtype fp8
```

Flag names are as found in 0.35.0 source and docs. The `--max-num-seqs` value is my choice for single-user use, to keep CUDA-graph and KV reservations small. `[UNVERIFIED tuning]`

---

## 5. llama.cpp with sm_120

### 5.1 Official prebuilt Linux CUDA binaries `[SRC]`

Source: the `ubuntu-cuda` job in llama.cpp's `.github/workflows/release.yml`, as vendored at f5e6915c2 in llama-cpp-python 0.3.38. That snapshot is from late November 2026.

**Build matrix:**
- x64 with CUDA 12.8.2. The asset label is `12.8`, and it is built with `-DGGML_CUDA_CCCL_VERSION=v3.4.3`.
- x64 with CUDA 13.5.0, label `13.5`.
- arm64 with CUDA 13.5.0.
- Labels were 13.3 or 13.4 before llama.cpp PR #28186, so select assets by regex.

**Build settings:**
- Container: `nvidia/cuda:<ver>-devel-ubuntu24.04`.
- CMake: `-DGGML_BACKEND_DL=ON -DGGML_NATIVE=OFF -DGGML_CPU_ALL_VARIANTS=ON -DGGML_CUDA=ON -DGGML_CUDA_NCCL=OFF`, with a `$ORIGIN` rpath.
- No `CMAKE_CUDA_ARCHITECTURES` is set; the workflow comment says "use the broad default arch set".

**Default CUDA archs** (`ggml/src/ggml-cuda/CMakeLists.txt`):
- Always: 75-virtual, 80-virtual, 86-real.
- With CUDA 11.8 or later: also 89-real and 90-virtual.
- With CUDA 12.8 or later: also **120a-real**.
- With CUDA 12.9 or later: also 103-real and 121a-real.
- With CUDA below 13: also 50, 61 and 70 virtual.
- So both the 12.8 and 13.5 x64 builds contain native sm_120a code.

**Release assets** (https://github.com/ggml-org/llama.cpp/releases):
- `llama-<tag>-bin-ubuntu-cuda-12.8-x64.tar.gz`
- `llama-<tag>-bin-ubuntu-cuda-13.5-x64.tar.gz`
- `cudart-llama-<tag>-bin-ubuntu-cuda-<label>-<arch>.tar.gz`, which contains `libcudart.so.N`, `libcublas.so.N` and `libcublasLt.so.N`. Extract it into the same directory as the binaries.

**Requirements:**
- glibc 2.39 or later, because the binaries are built on Ubuntu 24.04. `[INFERRED]`
- An NVIDIA driver of at least 570 for the 12.8 build, or at least 580 for 13.x. `[knowledge]`
- Possibly libgomp for the CPU backend variants. `[UNVERIFIED]`
- **Prefer the 12.8 build:** it runs on both molab drivers (580 and 595).

Fetching the assets:

```python
import json, re, urllib.request
rel = json.load(urllib.request.urlopen("https://api.github.com/repos/ggml-org/llama.cpp/releases/latest"))
assets = {a["name"]: a["browser_download_url"] for a in rel["assets"]}
pick = lambda pat: next(n for n in assets if re.search(pat, n))
main = pick(r"^llama-.*-bin-ubuntu-cuda-12\.8-x64\.tar\.gz$")
rt = pick(r"^cudart-llama-.*-bin-ubuntu-cuda-12\.8-x64\.tar\.gz$")
# Download both, extract into the same dir, find 'llama-server' in the tree
# (the archive's top-level layout is UNVERIFIED), then:
#   ./llama-server --version
#   ./llama-server --list-devices   (expect the RTX PRO 6000, compute capability 12.0)
```

### 5.2 pip-installable options

**No official pip package ships a prebuilt llama-server binary.**
- `llama-cpp-binaries`, `llama-cpp-server` and `llama-cpp-cuda` are not on PyPI.
- `llama-cpp-bin` 11434.0.0 is sdist only (it builds from source).
- The PyPI package named `cloudflared` is an unrelated Kivy package.

**llama-cpp-python 0.3.38 (2026-11-23):**
- Install the prebuilt CUDA wheel with `pip install llama-cpp-python==0.3.38 --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cu130`. Other indexes: cu118, cu121 to cu125, cu132.
- The wheels are for Python 3.10 to 3.12 only.
- The CUDA 13 wheels are built for "75-real;80-real;86-real;89-real;90-real;90-virtual". There is no sm_120 SASS, so on this GPU they rely on PTX JIT from compute_90. Expect a JIT delay at first load and no Blackwell-specific code paths. `[SRC README + CI]`
- Server: `python -m llama_cpp.server --model <gguf> --n_gpu_layers -1 --n_ctx 32768`. Exact flag names `[UNVERIFIED]`.

**Third-party sm_120 builds (untrusted, unverified):**
- ramin-mahmoodi/marimo-ai, release v1.0.0-blackwell
- NeckBozia/AITools
- akhaliq/llama-cpp-ricursive-cuda120
- keypaa/starskyzheng "llamaup"

**Building from source as a fallback:**
- Needs nvcc on PATH, cmake, and ninja or make. Mind molab issues #10929 and #11126.
- Use `cmake -B build -DGGML_CUDA=ON -DCMAKE_CUDA_ARCHITECTURES=120a && cmake --build build -j4 --target llama-server`.
- With 4 CPUs, expect it to take tens of minutes. `[UNVERIFIED]`

### 5.3 llama-server command and flags (Option A) `[SRC tools/server/README.md @f5e6915c2]`

```bash
./llama-server \
  -m /models/vulpecula-gguf/Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0/Sao10K_Llama-3.3-70B-Vulpecula-r1-Q8_0-00001-of-00002.gguf \
  -ngl all -c 32768 -fa on -np 1 \
  --host 127.0.0.1 --port 8080 \
  --jinja --reasoning-format none \
  --temp 0.75 --min-p 0.1 --repeat-penalty 1.1 --presence-penalty 1.1 --top-p 1.0 --top-k 0 \
  --api-key "$LLAMA_API_KEY" --no-ui
# 64K: -c 65536 -ctk q8_0 -ctv q8_0
```

**Model, context and GPU:**
- `-c`: default 0 means "loaded from model", which would be 131072 tokens and 40 GiB of KV. Set it explicitly.
- `-fa on|off|auto`: default auto.
- `-ngl N|auto|all`: default auto.
- `-fit on|off`: default on; it adjusts unset arguments so the model fits in memory. `-fitt` sets the margin (default 1024 MiB) and `-fitc` the minimum context (default 4096).
- `-ctk` / `-ctv`: default f16. Also accepts bf16, f8_e4m3, q8_0 and others.
- `-np`: default -1 (auto).

**Network and auth:**
- `--host`: default 127.0.0.1.
- `--port`: this README lists the default as 9931, so always set it.
- `--api-key` or `--api-key-file`.
- `--cors-origins`: default `*`.
- `-to`: timeout, default 3600 seconds.

**Chat template and reasoning:**
- `--jinja`: on by default.
- `--reasoning-format none|deepseek|deepseek-legacy`: default auto.
- `-rea on|off|auto` and `--reasoning-budget N`.
- `--prefill-assistant`: on by default. A trailing assistant message is continued, which is how to send `"<think>\n"`.
- `--chat-template-kwargs '{...}'`.

**Built-in UI:**
- `--no-ui` turns off the built-in "Llama Chat" UI.
- `--path DIR` serves static files, so a custom UI can be served from the same origin.

**Host memory:**
- `-lm / --load-mode auto|none|mmap|mlock|mmap+mlock|dio`. This version uses it instead of `--no-mmap`.
- `-cram / --cache-ram N`: a prompt cache in host RAM, default 8192 MiB.

**Other:** `--metrics`, `--sleep-idle-seconds`.

**With only 32 GiB of host RAM:**
- Consider `-lm none` to avoid a page-cache footprint of about 70 GiB under gVisor. Whether that actually helps is `[UNVERIFIED]`.
- Lower `-cram`, for example to 2048, if memory gets tight.

**Security:** never enable `--tools`, `--agent`, `--ui-mcp-proxy` or `--mcp-servers-*` on a server that is reachable from outside. They expose file read/write and `exec_shell_command` over the API.

**Endpoints:** `/health`, `/v1/chat/completions`, `/v1/completions`, `/completion`, `/tokenize`, `/props` (shows `chat_template`), `/slots`.

**GGUF splits:**
- bartowski's gguf-split parts: pass the `-00001-of-00002.gguf` file and llama.cpp loads the rest automatically.
- mradermacher's `.partXofY` files must be joined with `cat` first.

---

## 6. Public tunnels

### 6.0 Policy

See 3.6: on molab this is listed as abuse, with a risk of an account ban.

If a tunnel is used anyway:
- Bind the model servers to 127.0.0.1.
- Expose only a UI or proxy that requires authentication.
- Never expose the raw API without a key.

### 6.1 Cloudflare Quick Tunnel (TryCloudflare): free, no account

**Docs:**
- https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/
- Newer location: https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/ `[WEB]`

**Binary:** a static Go binary.

```bash
curl -L -o cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x cloudflared
./cloudflared tunnel --url http://127.0.0.1:7860 --no-autoupdate --metrics 127.0.0.1:20241
```

**Getting the URL:**
- It is printed on stderr in an INF box: "Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):" followed by `https://<random-words>.trycloudflare.com`. The message text is recalled from memory.
- Parse it with the regex `(?P<url>https?://\S+\.trycloudflare\.com)`, which pycloudflared 0.3.0 uses `[SRC]`.
- The metrics server's `/quicktunnel` endpoint returning `{"hostname": ...}` is `[UNVERIFIED]`.

**pycloudflared 0.3.0:** downloads `cloudflared-linux-amd64` from the same GitHub URL. It launches `cloudflared tunnel --url http://127.0.0.1:<port> [--metrics 127.0.0.1:<mport>]` and parses stderr. `[SRC]` The Python API is probably `try_cloudflare(port=...)` `[UNVERIFIED]`.

**Official limits:**
- 200 in-flight requests; beyond that, HTTP 429.
- "Quick Tunnels do not support Server-Sent Events (SSE)", and `text/event-stream` responses are held back. That rules out passing the OpenAI-style `stream: true` SSE straight through.
- No SLA; meant for testing.
- The hostname changes every time the tunnel starts.
- A `config.yaml` in `~/.cloudflared/` breaks quick tunnels.

**Probably also applies:** Cloudflare's roughly 100-second edge timeout (HTTP 524) when no bytes flow. `[UNVERIFIED]` Send keepalives.

**How to stream through it:**
- WebSocket from browser to UI backend, with the backend consuming vLLM or llama.cpp SSE on localhost. Cloudflare proxies WebSockets.
- Alternatively, chunked `fetch()` streaming of NDJSON. Whether non-SSE chunked streams pass through unbuffered is `[UNVERIFIED]`.

**Protected Quick Tunnels:** cloudflared 2026.9.3 and later add `--allowed-mail you@example.com` for email-OTP protection (changelog 2026-10-02). Details `[UNVERIFIED]`.

### 6.2 Alternatives that need no account

- **Pinggy:**
  - Command: `ssh -p 443 -R0:localhost:8080 a.pinggy.io`. The free tier gives 60-minute tunnels with a new random URL each time.
  - Official Python SDK on PyPI, `pinggy` 0.3.1: `import pinggy; t = pinggy.start_tunnel(forwardto="localhost:8080"); print(t.urls); t.wait()`. `[WEB/PyPI]`
- **localhost.run:**
  - Command: `ssh -R 80:localhost:8080 nokey@localhost.run`. Free and needs no signup.
  - It gives a random `*.lhr.life` URL `[UNVERIFIED]`.
- **bore:**
  - Command: `bore local 8080 --to bore.pub`, which exposes `bore.pub:<port>`.
  - Plain TCP with no TLS, so it is unsuitable for an authenticated UI.
  - Binary `bore-v0.6.0-x86_64-unknown-linux-musl.tar.gz` from https://github.com/ekzhang/bore/releases
- **ngrok:** needs an account and authtoken, so it is not account-free.
- **ssh client:** Pinggy and localhost.run need one. Whether molab has it is `[UNVERIFIED]`; check `which ssh`.

---

## Sources

**Hugging Face** (all `[HF-snapshot]`; not fetched directly):
- https://huggingface.co/Sao10K/Llama-3.3-70B-Vulpecula-r1, plus `/tree/main` and discussion #4
- https://huggingface.co/bartowski/Sao10K_Llama-3.3-70B-Vulpecula-r1-GGUF
- https://huggingface.co/mradermacher/Llama-3.3-70B-Vulpecula-r1-GGUF
- https://huggingface.co/mradermacher/Llama-3.3-70B-Vulpecula-r1-i1-GGUF
- https://huggingface.co/DevQuasar/Sao10K.Llama-3.3-70B-Vulpecula-r1-GGUF
- https://huggingface.co/sh0ck0r/Llama-3.3-70B-Vulpecula-r1-FP8-Dynamic
- https://huggingface.co/Firworks/Llama-3.3-70B-Vulpecula-r1-nvfp4
- The EXL2/EXL3/MLX repos named in section 2
- https://huggingface.co/Delta-Vector/Austral-70B-Preview (config.json)
- llm-explorer and Featherless pages for the model

**molab and marimo:**
- https://marimo.io/blog/reintroducing-molab
- https://molab.marimo.io/pages/molab/restrictions
- https://marimo.io/pages/molab/storage
- docs.nvidia.com/datascience/deployment/latest/platforms/molab/
- marimo-team/marimo issues #11058, #10428, #11503, #11453, #10928, #10929, #11126, #11383, and PR #11505
- marimo 0.26.1 wheel source

**vLLM:**
- https://pypi.org/project/vllm/0.35.0/
- https://wheels.vllm.ai/0.35.0/
- https://docs.vllm.ai/en/stable/features/quantization/online/
- vllm-project/vllm #47436, #47990, #47818, PR #47988, #32109, PR #68171
- vllm 0.35.0 sdist: https://files.pythonhosted.org/packages/64/c3/9929190a0ccfb44c3f70183decc1d10a1189b0b9547aa347b6a79479a5c1/vllm-0.35.0.tar.gz

**llm-compressor and compressed-tensors:** PyPI llmcompressor 0.15.0 and compressed-tensors 0.20.1 (wheel sources).

**llama.cpp:**
- https://github.com/ggml-org/llama.cpp/releases
- https://api.github.com/repos/ggml-org/llama.cpp/releases/latest
- llama-cpp-python 0.3.38 sdist: vendored llama.cpp workflow, CMake and server README
- https://abetlen.github.io/llama-cpp-python/whl/cu130

**Tunnels:**
- Cloudflare quick tunnel docs (URLs above)
- https://github.com/cloudflare/cloudflared/releases
- pycloudflared 0.3.0 (PyPI source)
- https://pypi.org/project/pinggy/
- https://localhost.run/
- https://github.com/ekzhang/bore
