from fastapi import APIRouter,Header,HTTPException
from ..config import env
from ..rag.ingestion import ingest
from .common import ok
router=APIRouter()
@router.post("/documents/ingest")
def run(x_admin_key:str=Header(default="")):
    key=env("ADMIN_API_KEY")
    if not key: raise HTTPException(503,"ADMIN_API_KEY is not configured")
    if x_admin_key!=key: raise HTTPException(403,"Admin key required")
    try: return ok({"ingested":ingest()})
    except RuntimeError as e: raise HTTPException(503,str(e))
