import json
from ..catalog import schemes
from .embeddings import Tfidf
from .vector_store import read_chunks
def retrieve(query):
    chunks=[dict(text=json.dumps(s,ensure_ascii=False),scheme=s,official=True) for s in schemes()]+read_chunks()
    scores=Tfidf().scores(query,[c["text"] for c in chunks])
    return [dict(c,score=score) for score,c in sorted(zip(scores,chunks),key=lambda x:-x[0])[:5] if score>0.04]
