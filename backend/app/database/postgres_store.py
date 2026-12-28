"""PostgreSQL persistence for the same session data used by the local store."""
import hashlib
import threading

from .store import Repository


class PostgresStore(Repository):
    def __init__(self, url):
        if not url:
            raise ValueError("DATABASE_URL is required for PostgreSQL storage")
        self.url = url
        self._ready = False
        self._lock = threading.Lock()

    def connect(self):
        import psycopg
        return psycopg.connect(self.url, connect_timeout=10)

    @staticmethod
    def key(session):
        # Matches the filenames used by JsonStore, allowing existing data to be imported.
        return hashlib.sha256(session.encode()).hexdigest()

    def ensure_schema(self):
        if self._ready:
            return
        with self._lock:
            if self._ready:
                return
            with self.connect() as conn:
                # Serialize initial table creation across application processes.
                conn.execute("SELECT pg_advisory_xact_lock(714203916)")
                conn.execute("CREATE TABLE IF NOT EXISTS session_data "
                             "(session_id text PRIMARY KEY, data jsonb NOT NULL)")
            self._ready = True

    def read(self, session):
        self.ensure_schema()
        with self.connect() as conn:
            row = conn.execute("SELECT data FROM session_data WHERE session_id = %s",
                               (self.key(session),)).fetchone()
            return row[0] if row else {"profiles": {}, "saved": {}, "results": {}}

    def write(self, session, data):
        from psycopg.types.json import Jsonb
        self.ensure_schema()
        with self.connect() as conn:
            conn.execute("INSERT INTO session_data (session_id, data) VALUES (%s, %s) "
                         "ON CONFLICT (session_id) DO UPDATE SET data = EXCLUDED.data",
                         (self.key(session), Jsonb(data)))

    def update(self, session, change):
        from psycopg.types.json import Jsonb
        self.ensure_schema()
        key = self.key(session)
        with self.connect() as conn:
            conn.execute("INSERT INTO session_data (session_id, data) VALUES (%s, %s) "
                         "ON CONFLICT (session_id) DO NOTHING",
                         (key, Jsonb({"profiles": {}, "saved": {}, "results": {}})))
            row = conn.execute("SELECT data FROM session_data WHERE session_id = %s FOR UPDATE",
                               (key,)).fetchone()
            data = row[0]
            result = change(data)
            conn.execute("UPDATE session_data SET data = %s WHERE session_id = %s",
                         (Jsonb(data), key))
            return result
