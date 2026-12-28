def test_profile_save_and_recommend(client, profile):
    headers={"X-Session-Id":"discovery-test"}
    created=client.post("/api/profile",json=profile,headers=headers)
    assert created.status_code==200
    profile_id=created.json()["data"]["id"]
    assert client.get("/api/profile/"+profile_id,headers=headers).json()["data"]["age"]==19
    response=client.post("/api/schemes/recommend",json={"profile_id":profile_id},headers=headers)
    matches=response.json()["data"]
    assert {s["id"] for s in matches}=={"pm-usp","up-post"}
    assert all(s["application_url"].startswith("https://") for s in matches)
    assert all(s["match_status"]=="MORE_INFORMATION_REQUIRED" for s in matches)
    updated=profile|{"education_level":"class_10","family_income_range":"above_5_lakh"}
    assert client.put("/api/profile/"+profile_id,json=updated,headers=headers).status_code==200
    matches=client.post("/api/schemes/recommend",json={"profile_id":profile_id},headers=headers).json()["data"]
    assert {s["id"] for s in matches}=={"up-pre"}

def test_income_and_state_filtering(client, profile):
    headers={"X-Session-Id":"filter-test"}
    high=profile|{"family_income_range":"above_5_lakh"}
    matches=client.post("/api/schemes/recommend",json=high,headers=headers).json()["data"]
    assert "pm-usp" not in {s["id"] for s in matches}
    assert client.post("/api/schemes/recommend",json=profile|{"state":"Delhi"},headers=headers).json()["data"]==[]

def test_agriculture_and_business_matches(client, profile):
    headers={"X-Session-Id":"purpose-test"}
    farmer=profile|{"occupation":"farmer","purpose":"agriculture_support","cultivable_land":True}
    matches=client.post("/api/schemes/recommend",json=farmer,headers=headers).json()["data"]
    assert [s["id"] for s in matches]==["pm-kisan"]
    assert matches[0]["match_status"]=="MORE_INFORMATION_REQUIRED"
    assert client.post("/api/schemes/recommend",json=farmer|{"cultivable_land":False},headers=headers).json()["data"]==[]
    business=profile|{"purpose":"business_support","new_enterprise":True}
    matches=client.post("/api/schemes/recommend",json=business,headers=headers).json()["data"]
    assert [s["id"] for s in matches]==["pmegp"]
    assert matches[0]["application_url"]=="https://kviconline.gov.in/"
    assert client.post("/api/schemes/recommend",json=business|{"age":17},headers=headers).json()["data"]==[]
