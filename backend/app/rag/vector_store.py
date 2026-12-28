import json
from ..config import DATA
def read_chunks():
    p=DATA/"store"/"chunks.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []
def write_chunks(chunks):
    p=DATA/"store"/"chunks.json"; p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(json.dumps(chunks,ensure_ascii=False),encoding="utf-8")
