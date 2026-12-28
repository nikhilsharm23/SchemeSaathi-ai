from .base import BaseAgent
from ..catalog import citation
from ..models.chat import Citation
class SourceVerifier(BaseAgent):
    name="Source Verifier"
    def run(self,s):
        official=[]
        for c in s.retrieved_chunks:
            if c.get("official") and c.get("scheme"):
                official.append(c)
                src=citation(c["scheme"])
                if c.get("document"):
                    src.update(name=c["document"],url=c["source_url"],last_verified_at=c["last_verified_at"],verification_status="verified")
                s.citations.append(Citation(**src))
        s.retrieved_chunks=official
        return s
