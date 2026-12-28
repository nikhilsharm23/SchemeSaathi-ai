from fastapi import APIRouter,Depends
from ..database.storage import store
from ..catalog import citation,STEPS,scheme_by_id
from .common import ok,session,scheme_for
router=APIRouter()
@router.post("/saved-schemes")
def save(body:dict,s=Depends(session)):
    scheme=scheme_for(body.get("scheme_id"))
    store.update(s,lambda d:d["saved"].__setitem__(scheme["id"],True))
    return ok({"id":scheme["id"]})
@router.get("/saved-schemes")
def list_saved(s=Depends(session)):
    d=store.read(s); out=[]
    for id in d["saved"]:
        x=scheme_by_id(id)
        if x is None:
            continue
        out.append({"scheme":x,"eligibility":d["results"].get(id),"checklist":{"documents":x["required_documents"],"steps":x["application_steps"] or STEPS,"source":citation(x)}})
    return ok(out)
@router.delete("/saved-schemes/{id}")
def remove(id:str,s=Depends(session)):
    store.update(s,lambda d:d["saved"].pop(id,None))
    return ok({"id":id})
