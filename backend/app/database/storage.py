"""Select local JSON or PostgreSQL once at application startup."""
import os

from ..config import env
from .json_store import JsonStore
from .postgres_store import PostgresStore


class Storage:
    def __init__(self, backend):
        self.backend = backend

    def read(self, session):
        return self.backend.read(session)

    def write(self, session, data):
        return self.backend.write(session, data)

    def update(self, session, change):
        return self.backend.update(session, change)


def create_backend():
    url = env("DATABASE_URL")
    mode = (os.getenv("STORAGE_BACKEND") or ("postgres" if url else "json")).lower()
    if mode == "postgres":
        return PostgresStore(url)
    if mode == "json":
        return JsonStore()
    raise ValueError("STORAGE_BACKEND must be json or postgres")


store = Storage(create_backend())
