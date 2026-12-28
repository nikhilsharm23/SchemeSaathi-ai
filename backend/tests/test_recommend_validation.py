import pytest


@pytest.mark.parametrize("body", [{}, {"age": 2}, {"profile_id": 123}])
def test_invalid_recommendation_input_returns_validation_error(client, body):
    response = client.post(
        "/api/schemes/recommend", json=body, headers={"X-Session-Id": "validation"}
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_recommendation_accepts_profile_reference(client, profile):
    headers = {"X-Session-Id": "validation"}
    created = client.post("/api/profile", json=profile, headers=headers)
    profile_id = created.json()["data"]["id"]
    response = client.post(
        "/api/schemes/recommend", json={"profile_id": profile_id}, headers=headers
    )
    assert response.status_code == 200
    assert isinstance(response.json()["data"], list)
