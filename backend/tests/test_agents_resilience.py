from app.agents.base import BaseAgent
from app.agents.orchestrator import Orchestrator
from app.models.agent_state import AgentState
class Broken(BaseAgent):
    name="Broken"
    def run(self,state): raise ValueError("example")
def test_recovery():
    s=AgentState(request_id="r",session_id="s")
    result=Orchestrator([Broken()]).run(s)
    assert result is s and "Broken failed: example" in s.warnings
