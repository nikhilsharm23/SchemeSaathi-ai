from pydantic import BaseModel, Field
from typing import Literal
class ChatRequest(BaseModel):
    message: str = Field(min_length=1,max_length=2000)
    profile_id: str | None = None
    language: Literal["hi","en"] | None = None
class Citation(BaseModel):
    name: str
    department: str
    url: str
    last_verified_at: str | None
    verification_status: str
