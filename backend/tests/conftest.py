import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database.storage import store
from app.database.json_store import JsonStore
@pytest.fixture(autouse=True)
def isolated(tmp_path):
    old=store.backend
    store.backend=JsonStore(tmp_path)
    yield
    store.backend=old
@pytest.fixture
def client(): return TestClient(app)
@pytest.fixture
def profile():
    return dict(state="Uttar Pradesh",age=19,education_level="undergraduate",occupation="student",family_income_range="1_to_2_lakh",purpose="education_scholarship",preferred_language="hi")
