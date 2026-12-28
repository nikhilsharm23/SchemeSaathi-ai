import json, hashlib, threading
from ..config import DATA
from .store import Repository
class JsonStore(Repository):
    def __init__(self, root=None):
        self.root = root or DATA / "store"
        self.lock = threading.RLock()
    def path(self, session):
        return self.root / (hashlib.sha256(session.encode()).hexdigest()+".json")
    def read(self, session):
        with self.lock:
            p=self.path(session)
            return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"profiles":{},"saved":{},"results":{}}
    def write(self, session, data):
        with self.lock:
            self.root.mkdir(parents=True,exist_ok=True)
            p=self.path(session)
            tmp=p.with_suffix(".tmp")
            tmp.write_text(json.dumps(data,ensure_ascii=False),encoding="utf-8")
            tmp.replace(p)
    def update(self, session, change):
        """Hold the lock for the entire read-modify-write operation."""
        with self.lock:
            data = self.read(session)
            result = change(data)
            self.write(session, data)
            return result
