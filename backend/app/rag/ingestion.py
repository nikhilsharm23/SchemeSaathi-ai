import json
from ..config import DATA
from .vector_store import write_chunks
from ..catalog import scheme_by_id
def ingest():
    files=list((DATA/"documents").glob("*.pdf"))
    chunks=[]
    if files:
        try: import fitz
        except ImportError: raise RuntimeError("Install PyMuPDF to ingest PDFs")
        for f in files:
            meta=f.with_suffix(".meta.json")
            m=json.loads(meta.read_text(encoding="utf-8")) if meta.exists() else {}
            scheme=scheme_by_id(m.get("scheme_id"))
            official=bool(scheme and m.get("source_url")==scheme["official_url"] and m.get("last_verified_at") and scheme["official_url"].startswith("https://"))
            with fitz.open(f) as pdf:
                for i,page in enumerate(pdf):
                    words=page.get_text().split()
                    for start in range(0,len(words),450):
                        chunks.append(dict(text=" ".join(words[start:start+500]),document=f.name,page=i+1,source_url=m.get("source_url"),last_verified_at=m.get("last_verified_at"),official=official,scheme=scheme))
    write_chunks(chunks)
    return len(chunks)
