from .base import BaseAgent
class DocumentAgent(BaseAgent):
    name="Document Agent"
    def run(self,s):
        s.documents=[d for scheme in s.matched_schemes for d in scheme["required_documents"]]
        return s
