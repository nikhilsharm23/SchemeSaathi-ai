import uuid
from ..models.agent_state import AgentState
from ..services.llm import answer
from .scheme_finder import SchemeFinder
from .source_verifier import SourceVerifier
from .document_agent import DocumentAgent
from .language_agent import LanguageAgent
class EligibilityAgent:
    def safe_run(self,s):
        if s.profile:
            from .eligibility import evaluate
            try: s.eligibility_results=[evaluate(s.profile,x) for x in s.matched_schemes]
            except Exception as e: s.warnings.append(f"Eligibility failed: {e}")
        return s
class Orchestrator:
    def __init__(self,agents=None):
        self.agents=agents if agents is not None else [SchemeFinder(),SourceVerifier(),EligibilityAgent(),DocumentAgent(),LanguageAgent()]
    def run(self,s):
        for a in self.agents: s=a.safe_run(s)
        return s
    def chat(self,session,query,language,profile=None):
        s=AgentState(request_id=str(uuid.uuid4()),session_id=session,query=query,language=language,profile=profile)
        s=self.run(s)
        s.answer=answer(s)
        return s
