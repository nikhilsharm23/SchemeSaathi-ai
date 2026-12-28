from fastapi import APIRouter,Depends
from ..agents.eligibility import evaluate
from ..catalog import recommend,citation
from ..database.storage import store
from .common import ok,session,profile_for,scheme_for
router=APIRouter()
@router.post("/eligibility/check")
def check(body:dict,s=Depends(session)):
    def change(d):
        p=profile_for(s,body.get("profile_id"))
        schemes=[scheme_for(body["scheme_id"])] if body.get("scheme_id") else recommend(p)
        results=[dict(evaluate(p,x).model_dump(),source=citation(x),scheme_name=x["scheme_name"]) for x in schemes]
        for r in results: d["results"][r["scheme_id"]]=r
        return results
    results=store.update(s,change)
    return ok(results)
