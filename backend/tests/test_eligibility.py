from app.agents.eligibility import evaluate
from app.catalog import schemes
from copy import deepcopy
def fixture_scheme():
    s=deepcopy(schemes()[0])
    s["eligibility_rules"]=dict(education_levels=["undergraduate"],occupations=["student"],max_family_income_annual=200000,min_age=18,max_age=25)
    s.pop("manual_checks",None)
    s.pop("additional_rules",None)
    return s
def test_pass(profile):
    assert evaluate(profile,fixture_scheme()).status=="POTENTIALLY_ELIGIBLE"
def test_income(profile):
    profile["family_income_range"]="2_to_5_lakh"
    assert evaluate(profile,fixture_scheme()).status=="NOT_ELIGIBLE_BASED_ON_AVAILABLE_INFO"
def test_missing(profile):
    del profile["age"]
    r=evaluate(profile,fixture_scheme())
    assert r.status=="MORE_INFORMATION_REQUIRED" and "age" in r.missing_fields
def test_pending(profile):
    assert evaluate(profile,schemes()[2]).status=="MORE_INFORMATION_REQUIRED"
def test_pm_fresh_requires_details(profile):
    r=evaluate(profile,schemes()[0])
    assert r.status=="MORE_INFORMATION_REQUIRED" and "application_stage" in r.missing_fields
def test_pm_fresh_complete(profile):
    profile.update(application_stage="fresh",class12_percentile=90,regular_degree=True,
                   recognized_institution=True,other_scholarship=False,gap_after_class12=False,first_year=True)
    result=evaluate(profile,schemes()[0])
    assert result.status=="MORE_INFORMATION_REQUIRED"
    assert schemes()[0]["manual_checks"][0] in result.missing_fields
def test_income_range_spanning_limit(profile):
    profile["family_income_range"]="2_to_5_lakh"
    assert "annual_income" in evaluate(profile,schemes()[0]).missing_fields
