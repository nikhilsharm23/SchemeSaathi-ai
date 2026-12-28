import json
from .config import DATA
def schemes():
    return json.loads((DATA/"schemes_seed.json").read_text(encoding="utf-8"))["schemes"]
def scheme_by_id(id):
    return next((s for s in schemes() if s["id"]==id),None)
def recommend(p):
    if p.get("state")!="Uttar Pradesh":
        return []
    category={"education_scholarship":"education","agriculture_support":"agriculture",
              "business_support":"business"}.get(p.get("purpose"))
    if not category: return []
    from .agents.eligibility import evaluate
    return [s for s in schemes() if s["state"]=="Uttar Pradesh" and s["category"]==category
            and (category!="education" or p.get("education_level") in s.get("discovery_levels",[]))
            and evaluate(p,s).status!="NOT_ELIGIBLE_BASED_ON_AVAILABLE_INFO"]
STEPS=["Open the official portal.","Register on the portal.","Fill in the application with your details.","Prepare and upload the required documents.","Submit the application.","Check the application status on the portal."]
def citation(s):
    return dict(name=s.get("source_name",s["scheme_name"]),department=s["department"],url=s.get("source_url",s["official_url"]),last_verified_at=s.get("source_checked_at") or s["last_verified_at"],verification_status=s["verification_status"])
