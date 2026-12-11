"""SQLite storage for characters, personas, chats, turns and candidates.

Data model (mirrors how hosted character-chat sites structure a conversation):

* A chat is an ordered list of *turns*.
* Each turn has one or more *candidates* (alternative versions of that message).
  Swiping on a character message switches between candidates; regenerating adds
  a new candidate. ``turns.primary_idx`` is the candidate that is shown and used
  as context for the next reply.
"""

from __future__ import annotations

import json
import secrets
import sqlite3
import threading
import time
from pathlib import Path
from typing import Any
from collections.abc import Iterable

SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS characters (
    id                 TEXT PRIMARY KEY,
    name               TEXT NOT NULL,
    tagline            TEXT NOT NULL DEFAULT '',
    description        TEXT NOT NULL DEFAULT '',
    greeting           TEXT NOT NULL DEFAULT '',
    alt_greetings      TEXT NOT NULL DEFAULT '[]',
    definition         TEXT NOT NULL DEFAULT '',
    system_prompt      TEXT NOT NULL DEFAULT '',
    avatar             TEXT NOT NULL DEFAULT '',
    tags               TEXT NOT NULL DEFAULT '[]',
    visibility         TEXT NOT NULL DEFAULT 'private',
    dynamic_greeting   INTEGER NOT NULL DEFAULT 0,
    definition_private INTEGER NOT NULL DEFAULT 0,
    voice              TEXT NOT NULL DEFAULT '{}',
    creator            TEXT NOT NULL DEFAULT '',
    builtin            INTEGER NOT NULL DEFAULT 0,
    liked              INTEGER NOT NULL DEFAULT 0,
    interactions       INTEGER NOT NULL DEFAULT 0,
    created_at         REAL NOT NULL,
    updated_at         REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS personas (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    avatar      TEXT NOT NULL DEFAULT '',
    is_default  INTEGER NOT NULL DEFAULT 0,
    created_at  REAL NOT NULL,
    updated_at  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS chats (
    id           TEXT PRIMARY KEY,
    kind         TEXT NOT NULL DEFAULT 'single',
    character_id TEXT,
    title        TEXT NOT NULL DEFAULT '',
    persona_id   TEXT,
    memory       TEXT NOT NULL DEFAULT '',
    scenario     TEXT NOT NULL DEFAULT '',
    style        TEXT NOT NULL DEFAULT 'balanced',
    settings     TEXT NOT NULL DEFAULT '{}',
    background   TEXT NOT NULL DEFAULT '',
    created_at   REAL NOT NULL,
    updated_at   REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS chats_updated ON chats(updated_at DESC);
CREATE INDEX IF NOT EXISTS chats_character ON chats(character_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS chat_members (
    chat_id      TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    character_id TEXT NOT NULL,
    position     INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (chat_id, character_id)
);

CREATE TABLE IF NOT EXISTS turns (
    id           TEXT PRIMARY KEY,
    chat_id      TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    seq          INTEGER NOT NULL,
    author       TEXT NOT NULL,
    character_id TEXT,
    primary_idx  INTEGER NOT NULL DEFAULT 0,
    pinned       INTEGER NOT NULL DEFAULT 0,
    created_at   REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS turns_chat ON turns(chat_id, seq);

CREATE TABLE IF NOT EXISTS candidates (
    id         TEXT PRIMARY KEY,
    turn_id    TEXT NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
    idx        INTEGER NOT NULL,
    content    TEXT NOT NULL DEFAULT '',
    reasoning  TEXT NOT NULL DEFAULT '',
    rating     INTEGER NOT NULL DEFAULT 0,
    is_final   INTEGER NOT NULL DEFAULT 1,
    edited     INTEGER NOT NULL DEFAULT 0,
    meta       TEXT NOT NULL DEFAULT '{}',
    created_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS candidates_turn ON candidates(turn_id, idx);
"""

JSON_FIELDS = {
    "characters": ("alt_greetings", "tags", "voice"),
    "chats": ("settings",),
    "candidates": ("meta",),
}
BOOL_FIELDS = {
    "characters": ("dynamic_greeting", "definition_private", "builtin", "liked"),
    "personas": ("is_default",),
    "turns": ("pinned",),
    "candidates": ("is_final", "edited"),
}

CHARACTER_FIELDS = (
    "name", "tagline", "description", "greeting", "alt_greetings", "definition",
    "system_prompt", "avatar", "tags", "visibility", "dynamic_greeting",
    "definition_private", "voice", "creator",
)
PERSONA_FIELDS = ("name", "description", "avatar", "is_default")
CHAT_FIELDS = ("title", "persona_id", "memory", "scenario", "style", "settings", "background")


def new_id(prefix: str = "") -> str:
    return prefix + secrets.token_urlsafe(12).replace("-", "x").replace("_", "y")


def now() -> float:
    return time.time()


class Database:
    """Thread-safe wrapper around a single SQLite connection."""

    def __init__(self, path: str | Path):
        self.path = str(path)
        Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(self.path, check_same_thread=False, isolation_level=None)
        self.conn.row_factory = sqlite3.Row
        self.lock = threading.RLock()
        with self.lock:
            self.conn.executescript(SCHEMA)

    # ------------------------------------------------------------------ helpers
    def _decode(self, table: str, row: sqlite3.Row | None) -> dict | None:
        if row is None:
            return None
        d = dict(row)
        for f in JSON_FIELDS.get(table, ()):
            if f in d:
                try:
                    d[f] = json.loads(d[f]) if d[f] else ([] if f in ("alt_greetings", "tags") else {})
                except (TypeError, ValueError):
                    d[f] = [] if f in ("alt_greetings", "tags") else {}
        for f in BOOL_FIELDS.get(table, ()):
            if f in d:
                d[f] = bool(d[f])
        return d

    @staticmethod
    def _encode(table: str, values: dict) -> dict:
        out = {}
        for k, v in values.items():
            if k in JSON_FIELDS.get(table, ()) and not isinstance(v, str):
                v = json.dumps(v, ensure_ascii=False)
            elif k in BOOL_FIELDS.get(table, ()):
                v = 1 if v else 0
            out[k] = v
        return out

    def execute(self, sql: str, params: Iterable[Any] = ()) -> sqlite3.Cursor:
        with self.lock:
            return self.conn.execute(sql, tuple(params))

    def query(self, table: str, sql: str, params: Iterable[Any] = ()) -> list[dict]:
        with self.lock:
            rows = self.conn.execute(sql, tuple(params)).fetchall()
        return [self._decode(table, r) for r in rows]

    def query_one(self, table: str, sql: str, params: Iterable[Any] = ()) -> dict | None:
        with self.lock:
            row = self.conn.execute(sql, tuple(params)).fetchone()
        return self._decode(table, row)

    def transaction(self):
        return _Tx(self)

    def _insert(self, table: str, values: dict) -> None:
        values = self._encode(table, values)
        cols = ", ".join(values)
        marks = ", ".join("?" for _ in values)
        self.execute(f"INSERT INTO {table} ({cols}) VALUES ({marks})", values.values())

    def _update(self, table: str, row_id: str, values: dict) -> None:
        if not values:
            return
        values = self._encode(table, values)
        sets = ", ".join(f"{k} = ?" for k in values)
        self.execute(f"UPDATE {table} SET {sets} WHERE id = ?", [*values.values(), row_id])

    # ----------------------------------------------------------------- settings
    def get_setting(self, key: str, default: Any = None) -> Any:
        with self.lock:
            row = self.conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
        if row is None:
            return default
        try:
            return json.loads(row["value"])
        except ValueError:
            return default

    def set_setting(self, key: str, value: Any) -> None:
        self.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, json.dumps(value, ensure_ascii=False)),
        )

    # --------------------------------------------------------------- characters
    def list_characters(self) -> list[dict]:
        return self.query("characters", "SELECT * FROM characters ORDER BY builtin ASC, updated_at DESC")

    def get_character(self, cid: str) -> dict | None:
        return self.query_one("characters", "SELECT * FROM characters WHERE id = ?", (cid,))

    def create_character(self, data: dict, *, cid: str | None = None, builtin: bool = False) -> dict:
        t = now()
        values = {k: data[k] for k in CHARACTER_FIELDS if k in data}
        values.update(id=cid or new_id("c_"), builtin=builtin, created_at=t, updated_at=t)
        self._insert("characters", values)
        return self.get_character(values["id"])

    def update_character(self, cid: str, data: dict) -> dict | None:
        values = {k: data[k] for k in CHARACTER_FIELDS if k in data}
        values["updated_at"] = now()
        self._update("characters", cid, values)
        return self.get_character(cid)

    def set_character_flag(self, cid: str, **values) -> None:
        self._update("characters", cid, values)

    def delete_character(self, cid: str) -> None:
        with self.transaction():
            chat_ids = [r["id"] for r in self.query("chats", "SELECT id FROM chats WHERE character_id = ?", (cid,))]
            for chat_id in chat_ids:
                self.execute("DELETE FROM chats WHERE id = ?", (chat_id,))
            self.execute("DELETE FROM chat_members WHERE character_id = ?", (cid,))
            self.execute("DELETE FROM characters WHERE id = ?", (cid,))

    def bump_interactions(self, cid: str, n: int = 1) -> None:
        self.execute("UPDATE characters SET interactions = interactions + ? WHERE id = ?", (n, cid))

    # ----------------------------------------------------------------- personas
    def list_personas(self) -> list[dict]:
        return self.query("personas", "SELECT * FROM personas ORDER BY is_default DESC, updated_at DESC")

    def get_persona(self, pid: str | None) -> dict | None:
        if not pid:
            return None
        return self.query_one("personas", "SELECT * FROM personas WHERE id = ?", (pid,))

    def default_persona(self) -> dict | None:
        return self.query_one("personas", "SELECT * FROM personas WHERE is_default = 1 LIMIT 1")

    def create_persona(self, data: dict) -> dict:
        t = now()
        values = {k: data[k] for k in PERSONA_FIELDS if k in data}
        values.update(id=new_id("p_"), created_at=t, updated_at=t)
        with self.transaction():
            if values.get("is_default"):
                self.execute("UPDATE personas SET is_default = 0")
            self._insert("personas", values)
        return self.get_persona(values["id"])

    def update_persona(self, pid: str, data: dict) -> dict | None:
        values = {k: data[k] for k in PERSONA_FIELDS if k in data}
        values["updated_at"] = now()
        with self.transaction():
            if values.get("is_default"):
                self.execute("UPDATE personas SET is_default = 0")
            self._update("personas", pid, values)
        return self.get_persona(pid)

    def delete_persona(self, pid: str) -> None:
        with self.transaction():
            self.execute("UPDATE chats SET persona_id = NULL WHERE persona_id = ?", (pid,))
            self.execute("DELETE FROM personas WHERE id = ?", (pid,))

    # -------------------------------------------------------------------- chats
    def create_chat(self, character_ids: list[str], *, persona_id: str | None, style: str = "balanced",
                    kind: str | None = None, title: str = "", scenario: str = "") -> dict:
        t = now()
        cid = new_id("ch_")
        kind = kind or ("group" if len(character_ids) > 1 else "single")
        with self.transaction():
            self._insert("chats", dict(
                id=cid, kind=kind, character_id=character_ids[0] if character_ids else None,
                title=title, persona_id=persona_id, style=style, scenario=scenario,
                created_at=t, updated_at=t,
            ))
            for pos, char_id in enumerate(character_ids):
                self.execute(
                    "INSERT INTO chat_members (chat_id, character_id, position) VALUES (?, ?, ?)",
                    (cid, char_id, pos),
                )
        return self.get_chat(cid)

    def get_chat(self, chat_id: str) -> dict | None:
        chat = self.query_one("chats", "SELECT * FROM chats WHERE id = ?", (chat_id,))
        if chat:
            chat["member_ids"] = [
                r["character_id"] for r in self.query(
                    "chat_members",
                    "SELECT character_id FROM chat_members WHERE chat_id = ? ORDER BY position",
                    (chat_id,),
                )
            ]
        return chat

    def update_chat(self, chat_id: str, data: dict, touch: bool = True) -> dict | None:
        values = {k: data[k] for k in CHAT_FIELDS if k in data}
        if touch:
            values["updated_at"] = now()
        self._update("chats", chat_id, values)
        return self.get_chat(chat_id)

    def touch_chat(self, chat_id: str) -> None:
        self.execute("UPDATE chats SET updated_at = ? WHERE id = ?", (now(), chat_id))

    def set_chat_members(self, chat_id: str, character_ids: list[str]) -> None:
        with self.transaction():
            self.execute("DELETE FROM chat_members WHERE chat_id = ?", (chat_id,))
            for pos, char_id in enumerate(character_ids):
                self.execute(
                    "INSERT INTO chat_members (chat_id, character_id, position) VALUES (?, ?, ?)",
                    (chat_id, char_id, pos),
                )
            kind = "group" if len(character_ids) > 1 else "single"
            self.execute(
                "UPDATE chats SET character_id = ?, kind = ? WHERE id = ?",
                (character_ids[0] if character_ids else None, kind, chat_id),
            )

    def delete_chat(self, chat_id: str) -> None:
        self.execute("DELETE FROM chats WHERE id = ?", (chat_id,))

    def list_chats(self, character_id: str | None = None, limit: int = 200) -> list[dict]:
        """Recent chats with a preview of the last message (for the sidebar / history)."""
        where, params = "", []
        if character_id:
            where = "WHERE c.character_id = ? OR c.id IN (SELECT chat_id FROM chat_members WHERE character_id = ?)"
            params = [character_id, character_id]
        sql = f"""
            SELECT c.*,
                   (SELECT COUNT(*) FROM turns t WHERE t.chat_id = c.id) AS turn_count,
                   (SELECT cand.content FROM turns t
                      JOIN candidates cand ON cand.turn_id = t.id AND cand.idx = t.primary_idx
                     WHERE t.chat_id = c.id ORDER BY t.seq DESC LIMIT 1) AS last_message,
                   (SELECT t.author FROM turns t WHERE t.chat_id = c.id ORDER BY t.seq DESC LIMIT 1) AS last_author
              FROM chats c {where}
             ORDER BY c.updated_at DESC
             LIMIT ?
        """
        chats = self.query("chats", sql, [*params, limit])
        if chats:
            ids = [c["id"] for c in chats]
            marks = ",".join("?" for _ in ids)
            members: dict[str, list[str]] = {}
            for r in self.query(
                "chat_members",
                f"SELECT chat_id, character_id FROM chat_members WHERE chat_id IN ({marks}) ORDER BY position",
                ids,
            ):
                members.setdefault(r["chat_id"], []).append(r["character_id"])
            for c in chats:
                c["member_ids"] = members.get(c["id"], [c["character_id"]] if c["character_id"] else [])
        return chats

    # -------------------------------------------------------------------- turns
    def list_turns(self, chat_id: str) -> list[dict]:
        turns = self.query("turns", "SELECT * FROM turns WHERE chat_id = ? ORDER BY seq", (chat_id,))
        if not turns:
            return []
        by_id = {t["id"]: t for t in turns}
        for t in turns:
            t["candidates"] = []
        cands = self.query(
            "candidates",
            "SELECT cand.* FROM candidates cand JOIN turns t ON t.id = cand.turn_id "
            "WHERE t.chat_id = ? ORDER BY cand.idx",
            (chat_id,),
        )
        for c in cands:
            by_id[c["turn_id"]]["candidates"].append(c)
        return turns

    def get_turn(self, turn_id: str) -> dict | None:
        turn = self.query_one("turns", "SELECT * FROM turns WHERE id = ?", (turn_id,))
        if turn:
            turn["candidates"] = self.query(
                "candidates", "SELECT * FROM candidates WHERE turn_id = ? ORDER BY idx", (turn_id,)
            )
        return turn

    def add_turn(self, chat_id: str, author: str, content: str = "", *, character_id: str | None = None,
                 is_final: bool = True, reasoning: str = "", extra_candidates: list[str] | None = None) -> dict:
        t = now()
        tid = new_id("t_")
        with self.transaction():
            row = self.conn.execute("SELECT COALESCE(MAX(seq), 0) + 1 AS s FROM turns WHERE chat_id = ?",
                                    (chat_id,)).fetchone()
            self._insert("turns", dict(id=tid, chat_id=chat_id, seq=row["s"], author=author,
                                       character_id=character_id, primary_idx=0, created_at=t))
            texts = [content] + list(extra_candidates or [])
            for i, text in enumerate(texts):
                self._insert("candidates", dict(
                    id=new_id("k_"), turn_id=tid, idx=i, content=text,
                    reasoning=reasoning if i == 0 else "", is_final=is_final if i == 0 else True,
                    created_at=t,
                ))
            self.execute("UPDATE chats SET updated_at = ? WHERE id = ?", (t, chat_id))
        return self.get_turn(tid)

    def add_candidate(self, turn_id: str, content: str = "", *, is_final: bool = False, make_primary: bool = True) -> dict:
        t = now()
        kid = new_id("k_")
        with self.transaction():
            row = self.conn.execute("SELECT COALESCE(MAX(idx), -1) + 1 AS i FROM candidates WHERE turn_id = ?",
                                    (turn_id,)).fetchone()
            self._insert("candidates", dict(id=kid, turn_id=turn_id, idx=row["i"], content=content,
                                            is_final=is_final, created_at=t))
            if make_primary:
                self.execute("UPDATE turns SET primary_idx = ? WHERE id = ?", (row["i"], turn_id))
        return self.query_one("candidates", "SELECT * FROM candidates WHERE id = ?", (kid,))

    def get_candidate(self, cand_id: str) -> dict | None:
        return self.query_one("candidates", "SELECT * FROM candidates WHERE id = ?", (cand_id,))

    def update_candidate(self, cand_id: str, **values) -> None:
        self._update("candidates", cand_id, values)

    def delete_candidate(self, cand_id: str) -> None:
        """Delete one candidate, re-number the rest, delete the turn if it became empty."""
        cand = self.get_candidate(cand_id)
        if not cand:
            return
        with self.transaction():
            self.execute("DELETE FROM candidates WHERE id = ?", (cand_id,))
            rest = self.query("candidates", "SELECT id FROM candidates WHERE turn_id = ? ORDER BY idx",
                              (cand["turn_id"],))
            if not rest:
                self.execute("DELETE FROM turns WHERE id = ?", (cand["turn_id"],))
                return
            for i, r in enumerate(rest):
                self.execute("UPDATE candidates SET idx = ? WHERE id = ?", (i, r["id"]))
            turn = self.query_one("turns", "SELECT * FROM turns WHERE id = ?", (cand["turn_id"],))
            if turn["primary_idx"] >= len(rest):
                self.execute("UPDATE turns SET primary_idx = ? WHERE id = ?", (len(rest) - 1, turn["id"]))

    def set_primary(self, turn_id: str, idx: int) -> None:
        self.execute("UPDATE turns SET primary_idx = ? WHERE id = ?", (idx, turn_id))

    def set_pinned(self, turn_id: str, pinned: bool) -> None:
        self.execute("UPDATE turns SET pinned = ? WHERE id = ?", (1 if pinned else 0, turn_id))

    def delete_turn(self, turn_id: str) -> None:
        self.execute("DELETE FROM turns WHERE id = ?", (turn_id,))

    def delete_turns_after(self, chat_id: str, seq: int) -> int:
        cur = self.execute("DELETE FROM turns WHERE chat_id = ? AND seq > ?", (chat_id, seq))
        return cur.rowcount

    def last_turn(self, chat_id: str) -> dict | None:
        row = self.query_one("turns", "SELECT id FROM turns WHERE chat_id = ? ORDER BY seq DESC LIMIT 1", (chat_id,))
        return self.get_turn(row["id"]) if row else None

    # ------------------------------------------------------------- import/export
    def dump_all(self) -> dict:
        tables = ["settings", "characters", "personas", "chats", "chat_members", "turns", "candidates"]
        with self.lock:
            return {t: [dict(r) for r in self.conn.execute(f"SELECT * FROM {t}").fetchall()] for t in tables}

    def restore_all(self, data: dict, replace: bool = False) -> dict:
        order = ["settings", "characters", "personas", "chats", "chat_members", "turns", "candidates"]
        counts = {}
        with self.transaction():
            if replace:
                for t in reversed(order):
                    self.conn.execute(f"DELETE FROM {t}")
            for t in order:
                rows = data.get(t) or []
                valid = {r["name"] for r in self.conn.execute(f"PRAGMA table_info({t})").fetchall()}
                n = 0
                for r in rows:
                    r = {k: v for k, v in r.items() if k in valid}
                    if not r:
                        continue
                    cols = ", ".join(r)
                    marks = ", ".join("?" for _ in r)
                    self.conn.execute(f"INSERT OR REPLACE INTO {t} ({cols}) VALUES ({marks})", tuple(r.values()))
                    n += 1
                counts[t] = n
        return counts


class _Tx:
    def __init__(self, db: Database):
        self.db = db

    def __enter__(self):
        self.db.lock.acquire()
        self.nested = self.db.conn.in_transaction
        if not self.nested:
            self.db.conn.execute("BEGIN")
        return self

    def __exit__(self, exc_type, exc, tb):
        try:
            if not self.nested:
                self.db.conn.execute("ROLLBACK" if exc_type else "COMMIT")
        finally:
            self.db.lock.release()
        return False
