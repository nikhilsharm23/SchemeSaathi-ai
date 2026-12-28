import json
import threading
import uuid
import datetime as dt
from pathlib import Path
from typing import Optional

from ..config import DATA

_LOCK = threading.Lock()
_PATH = DATA / "store" / "users.json"


def _read() -> list[dict]:
    if not _PATH.exists():
        return []
    text = _PATH.read_text(encoding="utf-8").strip()
    return json.loads(text) if text else []


def _write(users: list[dict]) -> None:
    _PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = _PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(users, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(_PATH)


def find_by_email(email: str) -> Optional[dict]:
    email = email.strip().lower()
    with _LOCK:
        return next((u for u in _read() if u["email"] == email), None)


def find_by_id(user_id: str) -> Optional[dict]:
    with _LOCK:
        return next((u for u in _read() if u["id"] == user_id), None)


def create(name: str, email: str, password_hash: str) -> dict:
    with _LOCK:
        users = _read()
        user = {
            "id": str(uuid.uuid4()),
            "name": name.strip(),
            "email": email.strip().lower(),
            "password_hash": password_hash,
            "created_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        }
        users.append(user)
        _write(users)
        return user