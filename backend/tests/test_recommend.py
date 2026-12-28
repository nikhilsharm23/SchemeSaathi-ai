from app.catalog import recommend
def test_recommend(profile):
    items=recommend(profile)
    assert items and all(s["state"]=="Uttar Pradesh" and s["category"]=="education" for s in items)
    assert recommend(profile|{"state":"Delhi"})==[]
