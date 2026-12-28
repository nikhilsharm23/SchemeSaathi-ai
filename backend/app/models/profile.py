from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator
State = Literal["Uttar Pradesh","Delhi","Bihar","Maharashtra","Other"]
Education = Literal["class_9","class_10","class_11","class_12","undergraduate","postgraduate","other"]
Occupation = Literal["student","farmer","job_seeker","entrepreneur","other"]
Income = Literal["below_1_lakh","1_to_2_lakh","2_to_5_lakh","above_5_lakh"]
class UserProfile(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(default=None,max_length=60)
    state: State
    age: int = Field(ge=10,le=60)
    education_level: Education
    occupation: Occupation
    family_income_range: Income
    annual_income: int | None = Field(default=None,ge=0)
    application_stage: Literal["fresh","renewal"] | None = None
    class12_percentile: float | None = Field(default=None,ge=0,le=100)
    regular_degree: bool | None = None
    recognized_institution: bool | None = None
    other_scholarship: bool | None = None
    gap_after_class12: bool | None = None
    first_year: bool | None = None
    purpose: Literal["education_scholarship","skill_development","agriculture_support","business_support","other"]
    cultivable_land: bool | None = None
    new_enterprise: bool | None = None
    highest_qualification: Literal["class_10","class_12","graduate","postgraduate","diploma","other"] | None = None
    study_stream: Literal["general","engineering","law","medical","other"] | None = None
    preferred_language: Literal["hi","en"] = "en"
    @model_validator(mode="after")
    def consistent_income(self):
        if self.annual_income is not None:
            n=self.annual_income
            valid={"below_1_lakh":n<=100000,"1_to_2_lakh":100000<n<=200000,
                   "2_to_5_lakh":200000<n<=500000,"above_5_lakh":n>500000}
            if not valid[self.family_income_range]:
                raise ValueError("Annual income must match the selected range")
        return self
    @model_validator(mode="before")
    @classmethod
    def reject_sensitive(cls, value):
        if isinstance(value,dict) and any(any(s in str(k).lower() for s in ("aadhaar","aadhar","aadhaar","bank_account","account_number","password","pan")) for k in value):
            raise ValueError("Sensitive fields are not collected")
        return value
