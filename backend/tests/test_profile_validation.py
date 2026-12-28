import pytest
from pydantic import ValidationError
from app.models.profile import UserProfile
@pytest.mark.parametrize("change",[{"age":5},{"aadhaar":"123"},{"aadhaar_extra":"x"},{"state":"Atlantis"}])
def test_invalid(profile,change):
    with pytest.raises(ValidationError): UserProfile.model_validate(profile|change)
def test_session_isolation(client,profile):
    h={"X-Session-Id":"one"}
    id=client.post("/api/profile",json=profile,headers=h).json()["data"]["id"]
    assert client.get("/api/profile/"+id,headers={"X-Session-Id":"two"}).status_code==404

def test_profile_update_clears_previous_results(client,profile):
    h={"X-Session-Id":"one"}
    id=client.post("/api/profile",json=profile,headers=h).json()["data"]["id"]
    checked=client.post("/api/eligibility/check",json={"profile_id":id},headers=h)
    assert checked.json()["data"]
    assert client.put("/api/profile/"+id,json=profile|{"age":20},headers=h).status_code==200
    assert client.get("/api/profile/"+id,headers=h).json()["data"]["age"]==20
    from app.database.storage import store
    assert store.read("one")["results"]=={}
