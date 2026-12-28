"""Run the built app on ports 3000/8000 with temporary profile storage."""
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
BACKEND = ROOT / "backend"


def request(path, body=None, method=None, base="http://127.0.0.1:3000"):
    data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
    req = Request(base + path, data=data, method=method,
                  headers={"Content-Type": "application/json", "X-Session-Id": "local-smoke"})
    with urlopen(req, timeout=25) as response:
        content = response.read()
        return json.loads(content)["data"] if "application/json" in response.headers.get("Content-Type", "") else content


def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=10)


def main():
    for port in (3000, 8000):
        with socket.socket() as sock:
            try:
                sock.bind(("127.0.0.1", port))
            except OSError as exc:
                raise RuntimeError(f"Port {port} is in use. Stop the local app before running this smoke test.") from exc
    processes = []
    with tempfile.TemporaryDirectory() as temp:
        env = os.environ.copy()
        env["SCHEME_SMOKE_STORE"] = temp
        options = {"creationflags": subprocess.CREATE_NO_WINDOW} if os.name == "nt" else {}
        with open(os.devnull, "w") as api_log, open(os.devnull, "w") as web_log:
            try:
                code = ("import os,uvicorn; from pathlib import Path; "
                        "from app.database.storage import store; from app.database.json_store import JsonStore; "
                        "store.backend=JsonStore(Path(os.environ['SCHEME_SMOKE_STORE'])/'store'); "
                        "from app.services import opportunities; "
                        "opportunities._disk_cache=Path(os.environ['SCHEME_SMOKE_STORE'])/'feeds'; "
                        "uvicorn.run('app.main:app',host='127.0.0.1',port=8000)")
                processes.append(subprocess.Popen([sys.executable, "-c", code], cwd=BACKEND,
                                                  env=env, stdout=api_log, stderr=subprocess.STDOUT, **options))
                processes.append(subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start",
                                                   "--hostname", "127.0.0.1", "--port", "3000"],
                                                  cwd=FRONTEND, env=env, stdout=web_log,
                                                  stderr=subprocess.STDOUT, **options))
                deadline = time.monotonic() + 90
                while time.monotonic() < deadline:
                    if any(p.poll() is not None for p in processes):
                        raise RuntimeError("A server exited. Ensure ports 3000 and 8000 are free and run npm run build first.")
                    try:
                        request("/health", base="http://127.0.0.1:8000")
                        request("/backend-api/schemes")
                        break
                    except OSError:
                        time.sleep(1)
                else:
                    raise RuntimeError("Servers did not become ready.")
                for page in ["/", "/profile", "/schemes", "/schemes/pm-usp",
                             "/opportunities", "/dashboard", "/compare", "/assistant", "/eligibility"]:
                    assert request(page), page
                    print("PASS page", page)
                profile = dict(state="Uttar Pradesh", age=19, education_level="undergraduate",
                               occupation="student", family_income_range="1_to_2_lakh",
                               purpose="education_scholarship", preferred_language="hi")
                pid = request("/backend-api/profile", profile)["id"]
                matches = request("/backend-api/schemes/recommend", {"profile_id": pid})
                assert any(s["id"] == "pm-usp" for s in matches)
                checklist = request("/backend-api/application/checklist", {"scheme_id": "pm-usp"})
                assert checklist["documents"] and checklist["steps"]
                result = request("/backend-api/eligibility/check", {"profile_id": pid, "scheme_id": "pm-usp"})
                assert result[0]["status"] == "MORE_INFORMATION_REQUIRED"
                request("/backend-api/saved-schemes", {"scheme_id": "pm-usp"})
                assert request("/backend-api/saved-schemes")[0]["scheme"]["id"] == "pm-usp"
                reply = request("/backend-api/assistant/chat", {"message": "प्रधानमंत्री किसान सम्मान निधि", "language": "hi"})
                assert "किसान" in reply["answer"] and reply["citations"]
                request("/backend-api/saved-schemes/pm-usp", method="DELETE")
                assert request("/backend-api/saved-schemes") == []
                print("PASS profile, recommendations, eligibility, checklist, saved schemes and Hindi chat")
                if "--live-feeds" in sys.argv:
                    feed = request("/backend-api/opportunities")
                    print("Government feed status:", ", ".join(
                        f"{s['id']}={s['status']}" + (f" ({s['reason']})" if s.get("reason") else "")
                        for s in feed["sources"]))
            finally:
                for process in reversed(processes):
                    stop(process)


if __name__ == "__main__":
    main()
