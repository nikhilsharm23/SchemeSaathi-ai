import httpx
from fastapi import APIRouter,HTTPException
from ..services.portal import check_portal
from .common import ok
router=APIRouter()
@router.post("/portal/refresh")
def refresh():
    try: return ok(check_portal())
    except (httpx.HTTPError,ValueError):
        raise HTTPException(503,"Government portal unavailable. Saved guidance remains available.")
