from fastapi import APIRouter,Depends
from pydantic import BaseModel, ConfigDict
from ..catalog import schemes,recommend,citation
from ..models.profile import UserProfile
from .common import ok,session,profile_for,scheme_for
router=APIRouter()
class ProfileReference(BaseModel):
    model_config = ConfigDict(extra="forbid")
    profile_id: str
@router.get("/schemes")
def all_schemes(): return ok(schemes())
@router.post("/schemes/recommend")
def rec(body:UserProfile | ProfileReference,s=Depends(session)):
    p=profile_for(s,body.profile_id) if isinstance(body,ProfileReference) else body.model_dump()
    from ..agents.eligibility import evaluate
    matches=[]
    for scheme in recommend(p):
        result=evaluate(p,scheme)
        matches.append(dict(scheme,match_status=result.status,match_missing=result.missing_fields))
    return ok(matches,["Coming soon. Currently only Uttar Pradesh is supported."] if p["state"]!="Uttar Pradesh" else [])
@router.get("/schemes/{id}")
def get(id:str): return ok(scheme_for(id))
@router.get("/schemes/{id}/documents")
def docs(id:str):
    s=scheme_for(id)
    return ok({"documents":s["required_documents"],"source":citation(s)})
@router.post("/application/checklist")
def checklist(body:dict):
    from ..catalog import STEPS
    s=scheme_for(body.get("scheme_id"))
    return ok({"documents":s["required_documents"], "steps":s["application_steps"] or STEPS,"source":citation(s)})
