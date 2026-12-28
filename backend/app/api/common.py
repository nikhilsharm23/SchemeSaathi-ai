from fastapi import Header, HTTPException
from ..database.storage import store
from ..catalog import scheme_by_id
def session(x_session_id: str = Header(default="")):
    if not x_session_id or len(x_session_id)>128: raise HTTPException(400,"Session ID required")
    return x_session_id
def ok(data,warnings=None):
    return {"data":data,"warnings":warnings or [],"error":None}
def profile_for(s,id):
    p=store.read(s)["profiles"].get(id)
    if not p: raise HTTPException(404,"Profile not found")
    return p
def scheme_for(id):
    s=scheme_by_id(id)
    if not s: raise HTTPException(404,"Scheme not found")
    return s
