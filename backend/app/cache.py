import json
import sqlite3
import time
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse
from app.schemas import AuditReport, PresetSummary, ScrapedPayload


def normalize_url(url: str) -> str:
    parsed = urlparse(url.strip())
    scheme = (parsed.scheme or "https").lower()
    netloc = parsed.netloc.lower()
    path = parsed.path.rstrip("/") or ""
    query = f"?{parsed.query}" if parsed.query else ""
    return f"{scheme}://{netloc}{path}{query}"


class StateStore:
    def __init__(self, db_path: str = "auditor_state.db") -> None:
        self.db_path = db_path
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS scrape_cache (
                    normalized_url TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    session_id TEXT PRIMARY KEY,
                    report_json TEXT NOT NULL,
                    screenshot_base64 TEXT,
                    created_at REAL NOT NULL,
                    expires_at REAL NOT NULL
                );
                CREATE TABLE IF NOT EXISTS chat_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    created_at REAL NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_history(session_id, id);
                """
            )

    def health_check(self) -> bool:
        try:
            with self._connect() as conn:
                conn.execute("SELECT 1;").fetchone()
            return True
        except Exception:
            return False

    def get_cached_scrape(self, url: str) -> Optional[ScrapedPayload]:
        key = normalize_url(url)
        now = time.time()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT payload_json, expires_at FROM scrape_cache WHERE normalized_url = ?",
                (key,),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= now:
                conn.execute("DELETE FROM scrape_cache WHERE normalized_url = ?", (key,))
                return None
            return ScrapedPayload.model_validate_json(row["payload_json"])

    def set_cached_scrape(
        self, url: str, payload: ScrapedPayload, ttl_seconds: int = 7200
    ) -> None:
        key = normalize_url(url)
        expires_at = time.time() + ttl_seconds
        with self._connect() as conn:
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
        now = time.time()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO sessions (session_id, report_json, screenshot_base64, created_at, expires_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(session_id) DO UPDATE SET
                    report_json = excluded.report_json,
                    screenshot_base64 = excluded.screenshot_base64,
                    expires_at = excluded.expires_at
                """,
                (session_id, report.model_dump_json(), screenshot_base64, now, now + ttl_seconds),
            )

    def get_session(self, session_id: str) -> Optional[tuple[AuditReport, Optional[str]]]:
        now = time.time()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT report_json, screenshot_base64, expires_at FROM sessions WHERE session_id = ?",
                (session_id,),
            ).fetchone()
            if not row:
                return None
            if row["expires_at"] <= now:
                conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
                return None
            return AuditReport.model_validate_json(row["report_json"]), row["screenshot_base64"]

    def append_chat_turn(self, session_id: str, role: str, content: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO chat_history (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
                (session_id, role, content, time.time()),
            )

    def get_chat_history(self, session_id: str, limit: int = 10) -> list[dict[str, str]]:
        with self._connect() as conn:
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
        for p in presets:
            self.save_session(
                p.session_id,
                p.report,
                screenshot_base64=p.screenshot_base64,
                ttl_seconds=30 * 86400,
            )
        return presets
