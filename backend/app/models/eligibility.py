from typing import Literal
from pydantic import BaseModel
Status = Literal["POTENTIALLY_ELIGIBLE","NOT_ELIGIBLE_BASED_ON_AVAILABLE_INFO","MORE_INFORMATION_REQUIRED"]
DISCLAIMER = "This is a preliminary check based on the information you provided. Final eligibility is decided by the concerned government department."
class EligibilityResult(BaseModel):
    scheme_id: str
    status: Status
    passed_rules: list[str]
    failed_rules: list[str]
    missing_fields: list[str]
    explanation: str
    disclaimer: str = DISCLAIMER
