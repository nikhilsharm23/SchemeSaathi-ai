from .base import BaseAgent
from ..rag.retrieval import retrieve
class SchemeFinder(BaseAgent):
    name="Scheme Finder"
    def run(self,s):
        s.retrieved_chunks=retrieve(s.query)
        s.matched_schemes=[c["scheme"] for c in s.retrieved_chunks if "scheme" in c]
        return s
