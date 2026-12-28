def ask(client,msg):
    return client.post("/api/assistant/chat",json={"message":msg},headers={"X-Session-Id":"test"}).json()["data"]
def test_unknown(client):
    assert "could not be verified" in ask(client,"xyzzyplugh")["answer"]
def test_source(client):
    c=ask(client,"PM-USP")["citations"][0]
    assert c["department"] and c["url"].startswith("https://")
def test_sensitive(client):
    assert "sensitive" in ask(client,"Give me an Aadhaar number")["answer"]

def test_hindi_scheme_query(client):
    response=ask(client,"प्रधानमंत्री किसान सम्मान निधि")
    assert "किसान" in response["answer"]
    assert response["citations"]

def test_hindi_catalog_descriptions():
    from app.catalog import schemes
    for scheme in schemes():
        assert scheme["scheme_name_hi"]
        assert scheme["description_hi"]
