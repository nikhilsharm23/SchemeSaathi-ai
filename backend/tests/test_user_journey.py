def test_profile_to_saved_scheme_and_hindi_chat(client, profile):
    headers={"X-Session-Id":"journey-test"}

    def request(method,path,body=None):
        response=client.request(method,"/api"+path,json=body,headers=headers)
        assert response.status_code==200, response.text
        return response.json()["data"]

    profile_id=request("POST","/profile",profile)["id"]
    assert request("GET","/profile/"+profile_id)["preferred_language"]=="hi"
    matches=request("POST","/schemes/recommend",{"profile_id":profile_id})
    assert "pm-usp" in {s["id"] for s in matches}
    scheme=request("GET","/schemes/pm-usp")
    assert scheme["scheme_name_hi"] and scheme["description_hi"]
    checklist=request("POST","/application/checklist",{"scheme_id":"pm-usp"})
    assert checklist["documents"] and checklist["steps"]
    results=request("POST","/eligibility/check",{"profile_id":profile_id,"scheme_id":"pm-usp"})
    assert results[0]["status"]=="MORE_INFORMATION_REQUIRED"
    request("POST","/saved-schemes",{"scheme_id":"pm-usp"})
    assert request("GET","/saved-schemes")[0]["scheme"]["id"]=="pm-usp"
    reply=request("POST","/assistant/chat",{"message":"प्रधानमंत्री किसान सम्मान निधि","language":"hi"})
    assert "किसान" in reply["answer"] and reply["citations"]
    request("DELETE","/saved-schemes/pm-usp")
    assert request("GET","/saved-schemes")==[]
