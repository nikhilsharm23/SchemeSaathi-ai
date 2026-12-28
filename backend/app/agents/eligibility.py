from ..models.eligibility import EligibilityResult
import json
BOUNDS={"below_1_lakh":100000,"1_to_2_lakh":200000,"2_to_5_lakh":500000,"above_5_lakh":float("inf")}
def evaluate(profile, scheme):
    p=profile if isinstance(profile,dict) else profile.model_dump()
    s=scheme if isinstance(scheme,dict) else scheme.model_dump()
    r=s["eligibility_rules"]
    passed=[]; failed=[]; missing=[]
    if "TODO_VERIFY" in json.dumps(r):
        return EligibilityResult(scheme_id=s["id"],status="MORE_INFORMATION_REQUIRED",passed_rules=[],failed_rules=[],missing_fields=[],explanation="Scheme criteria are pending verification.")
    def check(field, predicate, label):
        if p.get(field) is None:
            missing.append(field)
        elif predicate(p[field]):
            passed.append(label+" meets the listed rule.")
        else:
            failed.append(label+" exceeds or does not match the listed rule.")
    if r.get("education_levels"): check("education_level",lambda v:v in r["education_levels"],"Education level")
    if r.get("occupations"): check("occupation",lambda v:v in r["occupations"],"Occupation")
    for field,expected in s.get("profile_requirements",{}).items():
        check(field,lambda v,expected=expected:v==expected,field.replace("_"," ").capitalize())
    if r.get("max_family_income_annual") is not None:
        limit=r["max_family_income_annual"]
        upper=BOUNDS.get(p.get("family_income_range"),float("inf"))
        lower={"below_1_lakh":0,"1_to_2_lakh":100001,"2_to_5_lakh":200001,"above_5_lakh":500001}.get(p.get("family_income_range"),0)
        if p.get("annual_income") is not None:
            check("annual_income",lambda v:v<=limit,"Annual income")
        elif upper<=limit:
            passed.append("Income range meets the listed rule.")
        elif lower>limit:
            failed.append("Income range exceeds the listed rule.")
        else:
            missing.append("annual_income")
    if r.get("min_age") is not None or r.get("max_age") is not None:
        check("age",lambda v:(r.get("min_age") is None or v>=r["min_age"]) and (r.get("max_age") is None or v<=r["max_age"]),"Age")
    if s.get("additional_rules"):
        if p.get("application_stage")!="fresh":
            missing.append("application_stage" if not p.get("application_stage") else "Confirm renewal conditions on the official portal.")
        else:
            for field,expected in s["additional_rules"].items():
                if field=="class12_percentile":
                    check(field,lambda v:v>expected,"Class XII board percentile")
                else:
                    check(field,lambda v:v==expected,field.replace("_"," ").capitalize())
            if p.get("education_level")=="postgraduate":
                failed.append("Fresh applications require first-year undergraduate study.")
    if s.get("manual_checks"):
        missing.extend(s["manual_checks"])
    status="NOT_ELIGIBLE_BASED_ON_AVAILABLE_INFO" if failed else "MORE_INFORMATION_REQUIRED" if missing else "POTENTIALLY_ELIGIBLE"
    return EligibilityResult(scheme_id=s["id"],status=status,passed_rules=passed,failed_rules=failed,missing_fields=missing,explanation="Based on the available rules.")
