import httpx
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException

from .common import ok, session, profile_for
from ..services.opportunities import overview, scheme_detail, job_detail
from ..services.student_jobs import student_listings
from ..services.sarkari_result import fetch_links

router = APIRouter()


@router.get("/student-jobs")
def get_student_jobs(
    qualification: Literal["no_formal", "class_5", "class_8", "class_10", "class_12", "diploma", "graduate", "postgraduate"],
    subject: Literal["general", "law", "engineering", "medical", "other"] | None = None,
    refresh: bool = False,
):
    return ok(student_listings(qualification, subject, force=refresh))


@router.get("/student-jobs/sarkari-result/links")
def get_sarkari_result_links(path: str):
    try:
        return ok(fetch_links(path))
    except ValueError:
        raise HTTPException(400, "Invalid listing path")
    except httpx.HTTPError:
        raise HTTPException(503, "Listing is temporarily unavailable")


@router.get("/opportunities")
def get_opportunities(profile_id: str | None = None, refresh: bool = False, s=Depends(session)):
    profile = None
    missing = False
    if profile_id:
        try:
            profile = profile_for(s, profile_id)
        except HTTPException as exc:
            if exc.status_code != 404:
                raise
            missing = True
    return ok({**overview(profile, force=refresh), "profile_missing": missing})


@router.get("/opportunities/schemes/{slug}")
def get_scheme_detail(slug: str):
    try:
        return ok(scheme_detail(slug))
    except ValueError:
        raise HTTPException(400, "Invalid scheme identifier")
    except httpx.HTTPError:
        raise HTTPException(503, "myScheme is unavailable. Open the official page to view details.")


@router.get("/opportunities/job-details")
def get_job_detail(url: str, title: str | None = None):
    try:
        return ok(job_detail(url, title))
    except ValueError:
        raise HTTPException(400, "Unsupported notice URL")
    except ImportError:
        raise HTTPException(503, "PDF reader missing. Install backend requirements or open the official notice.")
    except (httpx.HTTPError, RuntimeError):
        raise HTTPException(503, "Notice details are unavailable. Open the official notice.")
