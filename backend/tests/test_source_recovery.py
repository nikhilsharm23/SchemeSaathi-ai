from datetime import datetime
import httpx

from app.config import load_env_file
from app.services import opportunities


def test_backend_env_loading(tmp_path):
    file = tmp_path / ".env"
    file.write_text('LLM_MODEL="example"\nLLM_API_KEY=local-value\n# comment\n', encoding="utf-8")
    env = {"LLM_API_KEY": "process-value"}
    load_env_file(file, env)
    assert env == {"LLM_MODEL": "example", "LLM_API_KEY": "process-value"}


def test_cached_feed_survives_restart_and_connection_failure(tmp_path, monkeypatch):
    monkeypatch.setattr(opportunities, "_disk_cache", tmp_path)
    monkeypatch.setattr(opportunities, "_cache", {})
    result = {"items": [{"title": "Public notice"}], "status": "live",
              "checked_at": datetime.now(opportunities.IST).isoformat()}
    opportunities.save_result("upsc", result)
    monkeypatch.setattr(opportunities, "_cache", {})
    def unavailable(*args, **kwargs):
        raise httpx.ConnectError("Connection failed")
    monkeypatch.setattr(opportunities.httpx, "get", unavailable)
    recovered = opportunities.fetch_source("upsc", force=True)
    assert recovered["status"] == "stale"
    assert recovered["reason"] == "connection"
    assert recovered["items"] == result["items"]
