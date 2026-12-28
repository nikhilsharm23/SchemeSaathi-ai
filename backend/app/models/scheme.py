from pydantic import BaseModel
class Document(BaseModel):
    name: str
    purpose: str
    mandatory: bool
class Scheme(BaseModel):
    id: str
    scheme_name: str
    description: str
    government_level: str
    state: str
    category: str
    department: str
    official_url: str
    last_verified_at: str | None
    verification_status: str
    eligibility_rules: dict
    required_documents: list[Document]
    application_steps: list[str]
