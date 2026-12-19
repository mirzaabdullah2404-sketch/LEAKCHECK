import os

os.environ.setdefault("SQLITE_DB_PATH", "/tmp/auditor_state.db")

from app.main import app  # noqa: E402, F401
