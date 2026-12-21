from contextlib import contextmanager
import hashlib
import hmac
import json
import os
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Iterator, Optional
from urllib.parse import parse_qsl, urlencode, urlparse
from pydantic import ValidationError
from app.schemas import AuditReport, PresetSummary, ScrapedPayload

TRACKING_QUERY_PARAMS = frozenset({"gclid", "fbclid", "msclkid", "_gl", "mc_cid", "mc_eid"})


def normalize_url(url: str) -> str:
    raw = url.strip()
    if raw and "://" not in raw:
        raw = f"https://{raw}"
    parsed = urlparse(raw)
    scheme = (parsed.scheme or "https").lower()

    hostname = (parsed.hostname or "").strip().lower()
    if hostname:
        try:
            hostname = hostname.encode("idna").decode("ascii")
        except UnicodeError:
            pass

    port = parsed.port
    include_port = port is not None and not (
        (scheme == "https" and port == 443) or (scheme == "http" and port == 80)
    )
    netloc = f"{hostname}:{port}" if include_port else hostname

    path = parsed.path.rstrip("/") or ""

    filtered_params = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in TRACKING_QUERY_PARAMS
    ]
    filtered_params.sort(key=lambda item: (item[0], item[1]))
    query = f"?{urlencode(filtered_params)}" if filtered_params else ""
    return f"{scheme}://{netloc}{path}{query}"


class StateStore:
    def __init__(
        self,
        db_path: str = "auditor_state.db",
        purge_interval_seconds: int = 600,
        chat_ttl_seconds: int = 86400,
    ) -> None:
        self.db_path = db_path
        self._purge_interval_seconds = purge_interval_seconds
        self._chat_ttl_seconds = chat_ttl_seconds
        self._last_purge_at: float = 0.0
        self._preset_templates: dict[str, PresetSummary] = {}
        self._init_db()

    @contextmanager
    def _connect(self, *, write: bool = False) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, timeout=10.0, isolation_level=None)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA busy_timeout=5000;")
            conn.execute("PRAGMA foreign_keys=ON;")
            if write:
                conn.execute("BEGIN IMMEDIATE;")
            yield conn
            if write and conn.in_transaction:
                conn.execute("COMMIT;")
        except Exception:
            if conn.in_transaction:
                conn.execute("ROLLBACK;")
            raise
        finally:
            conn.close()

    def _init_db(self) -> None:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        try:
            conn.execute("PRAGMA auto_vacuum=INCREMENTAL;")
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA synchronous=NORMAL;")
            conn.execute("PRAGMA foreign_keys=ON;")
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS scrape_cache (
                    normalized_url TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_scrape_expires ON scrape_cache(expires_at);

                CREATE TABLE IF NOT EXISTS sessions (
                    session_id TEXT PRIMARY KEY,
                    report_json TEXT NOT NULL,
                    screenshot_base64 TEXT,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

                CREATE TABLE IF NOT EXISTS chat_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL CHECK(role IN ('user', 'model')),
                    content TEXT NOT NULL,
                    created_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_history(session_id, id);
                CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_history(created_at);
                """
            )
            conn.commit()
        finally:
            conn.close()

    def health_check(self) -> bool:
        try:
            with self._connect(write=False) as conn:
                conn.execute("SELECT 1;").fetchone()
            return True
        except Exception:
            return False

    def purge_expired(self, *, force: bool = False) -> int:
        now = time.time()
        if not force and (now - self._last_purge_at) < self._purge_interval_seconds:
            return 0
        self._last_purge_at = now
        chat_cutoff = now - self._chat_ttl_seconds
        with self._connect(write=True) as conn:
            c1 = conn.execute("DELETE FROM scrape_cache WHERE expires_at <= ?", (now,)).rowcount
            c2 = conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,)).rowcount
            c3 = conn.execute(
                "DELETE FROM chat_history WHERE created_at <= ?", (chat_cutoff,)
            ).rowcount
            deleted = c1 + c2 + c3
        if deleted > 0:
            with self._connect(write=False) as conn:
                conn.execute("PRAGMA incremental_vacuum(200);")
        return deleted

    def get_cached_scrape(self, url: str) -> Optional[ScrapedPayload]:
        key = normalize_url(url)
        now = time.time()
        with self._connect(write=False) as conn:
            row = conn.execute(
                "SELECT payload_json, expires_at FROM scrape_cache WHERE normalized_url = ?",
                (key,),
            ).fetchone()
            if not row or row["expires_at"] <= now:
                return None
            try:
                return ScrapedPayload.model_validate_json(row["payload_json"])
            except ValidationError:
                return None

    def set_cached_scrape(
        self, url: str, payload: ScrapedPayload, ttl_seconds: int = 7200
    ) -> None:
        self.purge_expired()
        key = normalize_url(url)
        expires_at = time.time() + ttl_seconds
        with self._connect(write=True) as conn:
            conn.execute(
                """
                INSERT INTO scrape_cache (normalized_url, payload_json, expires_at)
                VALUES (?, ?, ?)
                ON CONFLICT(normalized_url) DO UPDATE SET
                    payload_json = excluded.payload_json,
                    expires_at = excluded.expires_at
                """,
                (key, payload.model_dump_json(), expires_at),
            )

    def save_session(
        self,
        session_id: str,
        report: AuditReport,
        screenshot_base64: Optional[str] = None,
        ttl_seconds: int = 86400,
    ) -> None:
        self.purge_expired()
        now = time.time()
        with self._connect(write=True) as conn:
            conn.execute(
                """
                INSERT INTO sessions (session_id, report_json, screenshot_base64, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(session_id) DO UPDATE SET
                    report_json = excluded.report_json,
                    screenshot_base64 = excluded.screenshot_base64,
                    created_at = excluded.created_at,
                    expires_at = excluded.expires_at
                """,
                (session_id, report.model_dump_json(), screenshot_base64, now, now + ttl_seconds),
            )

    def _sign_preset_nonce(self, preset_id: str, nonce: str) -> str:
        secret = (os.getenv("SESSION_HMAC_SECRET") or os.getenv("GEMINI_API_KEY") or "leakcheck-preset-key").encode(
            "utf-8"
        )
        return hmac.new(secret, f"{preset_id}:{nonce}".encode("utf-8"), hashlib.sha256).hexdigest()[:16]

    def get_session(self, session_id: str) -> Optional[tuple[AuditReport, Optional[str]]]:
        now = time.time()
        with self._connect(write=False) as conn:
            row = conn.execute(
                "SELECT report_json, screenshot_base64, expires_at FROM sessions WHERE session_id = ?",
                (session_id,),
            ).fetchone()
            if row and row["expires_at"] > now:
                return AuditReport.model_validate_json(row["report_json"]), row["screenshot_base64"]

        # Stateless HMAC-verified fallback for minted preset sessions across serverless containers
        if session_id.startswith("preset:"):
            parts = session_id.split(":", 2)
            if len(parts) == 3 and parts[1] in self._preset_templates and "." in parts[2]:
                preset_id = parts[1]
                nonce, sig = parts[2].rsplit(".", 1)
                expected = self._sign_preset_nonce(preset_id, nonce)
                if nonce and hmac.compare_digest(sig, expected):
                    preset = self._preset_templates[preset_id]
                    return preset.report, preset.screenshot_base64
        return None

    def append_chat_turn(self, session_id: str, role: str, content: str) -> None:
        with self._connect(write=True) as conn:
            conn.execute(
                "INSERT INTO chat_history (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                (session_id, role, content, time.time()),
            )

    def append_chat_exchange(
        self,
        session_id: str,
        user_query: str,
        model_answer: str,
        max_rows_per_session: int = 100,
    ) -> None:
        now = time.time()
        with self._connect(write=True) as conn:
            conn.execute(
                "INSERT INTO chat_history (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                (session_id, "user", user_query, now),
            )
            conn.execute(
                "INSERT INTO chat_history (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                (session_id, "model", model_answer, now),
            )
            conn.execute(
                """
                DELETE FROM chat_history
                WHERE session_id = ? AND id NOT IN (
                    SELECT id FROM chat_history
                    WHERE session_id = ?
                    ORDER BY id DESC
                    LIMIT ?
                )
                """,
                (session_id, session_id, max_rows_per_session),
            )

    def get_chat_history(self, session_id: str, limit: int = 10) -> list[dict[str, str]]:
        with self._connect(write=False) as conn:
            rows = conn.execute(
                """
                SELECT role, content FROM (
                    SELECT id, role, content FROM chat_history
                    WHERE session_id = ?
                    ORDER BY id DESC
                    LIMIT ?
                ) ORDER BY id ASC
                """,
                (session_id, limit),
            ).fetchall()
            return [{"role": r["role"], "content": r["content"]} for r in rows]

    def load_presets(self, presets_path: Optional[Path] = None) -> list[PresetSummary]:
        path = presets_path or (Path(__file__).parent / "presets_data.json")
        raw = json.loads(path.read_text(encoding="utf-8"))
        presets = [PresetSummary.model_validate(item) for item in raw]
        self._preset_templates = {p.preset_id: p for p in presets}
        return self.get_presets()

    def get_presets(self) -> list[PresetSummary]:
        minted: list[PresetSummary] = []
        for preset in self._preset_templates.values():
            nonce = uuid.uuid4().hex[:16]
            sig = self._sign_preset_nonce(preset.preset_id, nonce)
            session_id = f"preset:{preset.preset_id}:{nonce}.{sig}"
            minted.append(preset.model_copy(update={"session_id": session_id}))
        return minted
