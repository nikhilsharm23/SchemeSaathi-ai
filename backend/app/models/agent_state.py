from pydantic import BaseModel, Field
from .chat import Citation
from .eligibility import EligibilityResult
class AgentState(BaseModel):
    request_id: str
    session_id: str
    profile: dict | None = None
    language: str = "en"
    query: str = ""
    matched_schemes: list[dict] = Field(default_factory=list)
    retrieved_chunks: list[dict] = Field(default_factory=list)
    citations: list[Citation] = Field(default_factory=list)
    eligibility_results: list[EligibilityResult] = Field(default_factory=list)
    documents: list[dict] = Field(default_factory=list)
    answer: str = ""
    warnings: list[str] = Field(default_factory=list)
