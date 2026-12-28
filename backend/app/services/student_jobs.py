"""Education-based guidance for open government examination listings."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

from . import opportunities as feed

QUALIFICATIONS = {"no_formal": 0, "class_5": 1, "class_8": 2, "class_10": 3,
                  "class_12": 4, "diploma": 4, "graduate": 5, "postgraduate": 6}
JOB_SOURCES = ("upsc_notifications", "uppsc", "upsc_recruitment", "sarkari_result")


def education_match(hint, qualification, subject=None):
    if hint == "class_5":
        return "match" if QUALIFICATIONS[qualification] >= QUALIFICATIONS["class_5"] else "higher_qualification"
    if hint == "class_8":
        return "match" if QUALIFICATIONS[qualification] >= QUALIFICATIONS["class_8"] else "higher_qualification"
    if hint == "class_10":
        return "match" if QUALIFICATIONS[qualification] >= QUALIFICATIONS["class_10"] else "higher_qualification"
    if hint == "class_12":
        return "match" if QUALIFICATIONS[qualification] >= QUALIFICATIONS["class_12"] else "higher_qualification"
    if hint == "graduate":
        return "match" if QUALIFICATIONS[qualification] >= QUALIFICATIONS["graduate"] else "higher_qualification"
    if hint in ("law", "engineering"):
        if QUALIFICATIONS[qualification] < QUALIFICATIONS["graduate"]:
            return "higher_qualification"
        if subject in ("general", "law", "engineering", "medical") and subject != hint:
            return "subject_mismatch"
        return "match" if subject == hint else "review"
    return "review"


def student_listings(qualification, subject=None, force=False):
    now = datetime.now(feed.IST)
    with ThreadPoolExecutor(max_workers=len(JOB_SOURCES)) as pool:
        results = dict(zip(JOB_SOURCES, pool.map(lambda key: feed.fetch_source(key, force=force), JOB_SOURCES)))
    jobs = []
    for key, result in results.items():
        for item in result["items"]:
            try:
                deadline = datetime.fromisoformat(item["deadline"]) if item.get("deadline") else None
                published = datetime.fromisoformat(item["published"]).date() if item.get("published") else None
                if deadline and (deadline.tzinfo is None or deadline < now):
                    continue
                if not deadline and not published and key != "sarkari_result":
                    continue
                if published and not (now.date() - timedelta(days=90) <= published <= now.date()):
                    continue
            except (ValueError, TypeError):
                continue
            match = education_match(item.get("qualification_hint", "review"), qualification, subject)
            if match in ("higher_qualification", "subject_mismatch"):
                continue
            jobs.append({**item, "education_match": match, "source_status": result["status"]})
    jobs.sort(key=lambda j: (j["education_match"] != "match", not bool(j.get("published")),
                             -(datetime.fromisoformat(j["published"]).toordinal()) if j.get("published") else 0,
                             j.get("deadline") or "9999"))
    sources = [{"id": key, "name": feed.SOURCES[key][0], "url": feed.BROWSE_URLS[key],
                "status": result["status"], "reason": result.get("reason"),
                "checked_at": result["checked_at"]} for key, result in results.items()]
    return {"jobs": jobs, "sources": sources}
