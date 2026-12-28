from fastapi import APIRouter, Depends, HTTPException
from uuid import uuid4
from ..models.profile import UserProfile
from ..database.storage import store
from .common import session,ok,profile_for
router=APIRouter()
@router.post("/profile")
def create(p:UserProfile,s=Depends(session)):
    id=str(uuid4())
    def change(d):
        d["profiles"][id]=p.model_dump()
    store.update(s,change)
    return ok({"id":id})
@router.get("/profile/{id}")
def get(id:str,s=Depends(session)):
    return ok(dict(profile_for(s,id),id=id))
@router.put("/profile/{id}")
def update(id:str,p:UserProfile,s=Depends(session)):
    def change(d):
        if id not in d["profiles"]:
            raise HTTPException(404,"Profile not found")
        d["profiles"][id]=p.model_dump()
        d["results"]={}
    store.update(s,change)
    return ok({"id":id})
