"""Character card import/export.

Import understands:
  * this app's own export (chara_card_v2 with ``extensions.charchat``),
  * Tavern / SillyTavern character cards V1, V2 and V3 (JSON, or PNG with a
    ``chara`` / ``ccv3`` tEXt chunk),
  * character JSON exported from hosted character-chat sites (fields such as
    ``name``, ``title``, ``description``, ``greeting``, ``definition``).
"""

from __future__ import annotations

import base64
import json
import re
import struct
import zlib

PNG_SIG = b"\x89PNG\r\n\x1a\n"


def _chunks(data: bytes):
    if not data.startswith(PNG_SIG):
        raise ValueError("not a PNG file")
    pos = 8
    while pos + 8 <= len(data):
        (length,) = struct.unpack(">I", data[pos:pos + 4])
        ctype = data[pos + 4:pos + 8]
        body = data[pos + 8:pos + 8 + length]
        yield pos, ctype, body, 12 + length
        pos += 12 + length
        if ctype == b"IEND":
            break


def png_text(data: bytes) -> dict[str, str]:
    out: dict[str, str] = {}
    for _, ctype, body, _ in _chunks(data):
        try:
            if ctype == b"tEXt":
                k, _, v = body.partition(b"\x00")
                out[k.decode("latin-1")] = v.decode("latin-1")
            elif ctype == b"zTXt":
                k, _, rest = body.partition(b"\x00")
                out[k.decode("latin-1")] = zlib.decompress(rest[1:]).decode("latin-1")
            elif ctype == b"iTXt":
                k, _, rest = body.partition(b"\x00")
                compressed = rest[0] == 1
                rest = rest[2:]
                _, _, rest = rest.partition(b"\x00")  # language tag
                _, _, text = rest.partition(b"\x00")  # translated keyword
                if compressed:
                    text = zlib.decompress(text)
                out[k.decode("latin-1")] = text.decode("utf-8")
        except (ValueError, zlib.error, IndexError):
            continue
    return out


def png_set_text(data: bytes, key: str, value: str) -> bytes:
    """Return PNG bytes with a tEXt chunk ``key`` (replacing existing ones)."""
    out = [PNG_SIG]
    payload = key.encode("latin-1") + b"\x00" + value.encode("latin-1")
    chunk = struct.pack(">I", len(payload)) + b"tEXt" + payload
    chunk += struct.pack(">I", zlib.crc32(b"tEXt" + payload) & 0xFFFFFFFF)
    for pos, ctype, body, size in _chunks(data):
        if ctype == b"tEXt" and body.split(b"\x00", 1)[0].decode("latin-1") in (key, "ccv3", "chara"):
            continue
        if ctype == b"IEND":
            out.append(chunk)
        out.append(data[pos:pos + size])
    return b"".join(out)


def _first_sentence(text: str, limit: int) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    m = re.match(r"(.+?[.!?])(\s|$)", text)
    s = m.group(1) if m else text
    return s if len(s) <= limit else s[: limit - 1].rstrip() + "…"


def _str(v) -> str:
    return v if isinstance(v, str) else ""


def card_to_character(obj: dict) -> dict:
    if not isinstance(obj, dict):
        raise ValueError("card JSON must be an object")
    # Hosted-site exports sometimes wrap the character object.
    if isinstance(obj.get("character"), dict) and "name" in obj["character"]:
        obj = obj["character"]
    data = obj.get("data") if isinstance(obj.get("data"), dict) else obj

    ext = (data.get("extensions") or {}) if isinstance(data.get("extensions"), dict) else {}
    own = ext.get("charchat")
    if isinstance(own, dict) and own.get("name"):
        allowed = ("name", "tagline", "description", "greeting", "alt_greetings", "definition", "system_prompt",
                   "tags", "visibility", "dynamic_greeting", "definition_private", "voice", "creator")
        return {k: own[k] for k in allowed if k in own}

    name = _str(data.get("name")) or _str(data.get("char_name")) or _str(data.get("participant__name")) or "Unnamed"
    tagline = _str(data.get("title")) or _str(data.get("tagline"))
    description = _str(data.get("description")) or _str(data.get("char_persona"))
    greeting = _str(data.get("first_mes")) or _str(data.get("greeting")) or _str(data.get("char_greeting"))
    definition = _str(data.get("definition"))
    personality = _str(data.get("personality"))
    scenario = _str(data.get("scenario")) or _str(data.get("world_scenario"))
    examples = _str(data.get("mes_example")) or _str(data.get("example_dialogue"))
    notes = _str(data.get("creator_notes"))

    is_tavern = "first_mes" in data or "mes_example" in data or obj.get("spec", "").startswith("chara_card")
    if is_tavern:
        # Tavern "description" is the long definition; keep a short blurb as the description.
        parts = [p for p in (description,
                             f"Personality: {personality}" if personality else "",
                             f"Scenario: {scenario}" if scenario else "",
                             ("Example dialogue:\n" + examples.replace("<START>", "").strip()) if examples else "")
                 if p]
        definition = "\n\n".join(parts)
        blurb = notes.strip() or description
        description = _first_sentence(blurb, 300)
        if not tagline:
            tagline = _first_sentence(notes or description, 50)
    tags = data.get("tags") if isinstance(data.get("tags"), list) else []
    alt = data.get("alternate_greetings") if isinstance(data.get("alternate_greetings"), list) else []
    return {
        "name": name.strip()[:60] or "Unnamed",
        "tagline": _first_sentence(tagline, 50) if len(tagline.strip()) > 50 else tagline.strip(),
        "description": description.strip(),
        "greeting": greeting.strip(),
        "alt_greetings": [g for g in alt if isinstance(g, str) and g.strip()][:30],
        "definition": definition.strip(),
        "system_prompt": _str(data.get("system_prompt")).strip(),
        "tags": [str(t)[:30] for t in tags][:20],
        "creator": _str(data.get("creator")) or _str(data.get("user__username")),
    }


def parse_card(raw: bytes) -> tuple[dict, bytes | None]:
    """Return (character fields, avatar PNG bytes or None)."""
    if raw.startswith(PNG_SIG):
        chunks = png_text(raw)
        payload = chunks.get("ccv3") or chunks.get("chara")
        if not payload:
            raise ValueError("This PNG does not contain character card data.")
        try:
            obj = json.loads(base64.b64decode(payload).decode("utf-8"))
        except ValueError:
            obj = json.loads(payload)
        return card_to_character(obj), raw
    try:
        obj = json.loads(raw.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError) as e:
        raise ValueError("The file is not a character card (expected .json or .png).") from e
    return card_to_character(obj), None


def character_to_card(ch: dict) -> dict:
    """Export as a chara_card_v2 object that other apps can read, lossless for this app."""
    own = {k: ch.get(k) for k in ("name", "tagline", "description", "greeting", "alt_greetings", "definition",
                                    "system_prompt", "tags", "visibility", "dynamic_greeting",
                                    "definition_private", "voice", "creator")}
    long_desc = "\n\n".join(p for p in (ch.get("description", ""), ch.get("definition", "")) if p)
    return {
        "spec": "chara_card_v2",
        "spec_version": "2.0",
        "data": {
            "name": ch.get("name", ""),
            "description": long_desc,
            "personality": "",
            "scenario": "",
            "first_mes": ch.get("greeting", ""),
            "mes_example": "",
            "creator_notes": ch.get("tagline", ""),
            "system_prompt": ch.get("system_prompt", ""),
            "post_history_instructions": "",
            "alternate_greetings": ch.get("alt_greetings") or [],
            "tags": ch.get("tags") or [],
            "creator": ch.get("creator", ""),
            "character_version": "1",
            "extensions": {"charchat": own},
        },
    }


def card_png(avatar_png: bytes, card: dict) -> bytes:
    payload = base64.b64encode(json.dumps(card, ensure_ascii=False).encode("utf-8")).decode("ascii")
    return png_set_text(avatar_png, "chara", payload)
