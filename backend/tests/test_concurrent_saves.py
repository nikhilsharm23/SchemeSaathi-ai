from concurrent.futures import ThreadPoolExecutor

from app.database.storage import store


def test_parallel_profile_saves_do_not_lose_records(client, profile):
    headers = {"X-Session-Id": "parallel-profiles"}
    def create(_):
        response = client.post("/api/profile", json=profile, headers=headers)
        assert response.status_code == 200
        return response.json()["data"]["id"]
    with ThreadPoolExecutor(max_workers=12) as pool:
        ids = list(pool.map(create, range(40)))
    assert set(store.read("parallel-profiles")["profiles"]) == set(ids)


def test_parallel_saved_schemes_and_profile_are_preserved(client, profile):
    headers = {"X-Session-Id": "parallel-mixed"}
    ids = ["pm-usp", "nmmss", "up-post", "up-pre", "pm-kisan", "pmegp"]
    def save(id):
        return client.post("/api/saved-schemes", json={"scheme_id": id}, headers=headers).status_code
    with ThreadPoolExecutor(max_workers=8) as pool:
        assert all(status == 200 for status in pool.map(save, ids))
    assert set(store.read("parallel-mixed")["saved"]) == set(ids)
