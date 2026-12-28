import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest

from app.database.json_store import JsonStore
from app.database.postgres_store import PostgresStore
from app.database.storage import create_backend


def test_storage_selection(monkeypatch):
    monkeypatch.delenv("STORAGE_BACKEND", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    assert isinstance(create_backend(), JsonStore)
    monkeypatch.setenv("DATABASE_URL", "postgresql://example.invalid/app")
    assert isinstance(create_backend(), PostgresStore)
    monkeypatch.setenv("STORAGE_BACKEND", "json")
    assert isinstance(create_backend(), JsonStore)


def test_postgres_requires_connection_string(monkeypatch):
    monkeypatch.setenv("STORAGE_BACKEND", "postgres")
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(ValueError, match="DATABASE_URL"):
        create_backend()


@pytest.mark.skipif(not os.getenv("TEST_DATABASE_URL"), reason="Dedicated PostgreSQL test database not configured")
def test_postgres_persistence_and_concurrent_updates():
    database = PostgresStore(os.environ["TEST_DATABASE_URL"])
    session = "test-" + str(uuid4())
    try:
        def add(i):
            database.update(session, lambda data: data["saved"].__setitem__(str(i), True))

        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(add, range(12)))
        # A separate instance must see the committed data.
        assert len(PostgresStore(os.environ["TEST_DATABASE_URL"]).read(session)["saved"]) == 12
        with pytest.raises(RuntimeError):
            database.update(session, lambda data: (_ for _ in ()).throw(RuntimeError("rollback")))
        assert len(database.read(session)["saved"]) == 12
    finally:
        with database.connect() as conn:
            conn.execute("DELETE FROM session_data WHERE session_id = %s", (database.key(session),))
