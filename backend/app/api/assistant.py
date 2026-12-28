import re
from fastapi import APIRouter,Depends,HTTPException
from ..models.chat import ChatRequest
from ..agents.orchestrator import Orchestrator
from .common import ok,session,profile_for
router=APIRouter()
@router.post("/assistant/chat")
def chat(body:ChatRequest,s=Depends(session)):
    lang=body.language or ("hi" if re.search(r"[ऀ-ॿ]",body.message) else "en")
    if re.search(r"aadhaar|aadhar|bank|password|account number|आधार|बैंक|पासवर्ड",body.message,re.I):
        return ok({"answer":"संवेदनशील जानकारी साझा न करें।" if lang=="hi" else "Please do not share sensitive information.","citations":[]})
    p=None
    if body.profile_id:
        try:
            p=profile_for(s,body.profile_id)
        except HTTPException as exc:
            if exc.status_code!=404:
                raise
    state=Orchestrator().chat(s,body.message,lang,p)
    return ok({"answer":state.answer,"citations":[c.model_dump() for c in state.citations]},state.warnings)
