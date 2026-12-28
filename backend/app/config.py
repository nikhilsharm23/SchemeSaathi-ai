import os
from pathlib import Path
DATA = Path(__file__).resolve().parents[1] / "data"

def load_env_file(path, environ=None):
    """Load simple KEY=value settings without overriding process settings."""
    environ = os.environ if environ is None else environ
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].lstrip()
        key, sep, value = line.partition("=")
        key, value = key.strip(), value.strip()
        if not sep or not key.isidentifier():
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        elif " #" in value:
            value = value.split(" #", 1)[0].rstrip()
        environ.setdefault(key, value)

load_env_file(DATA.parent / ".env")

def env(name):
    return os.getenv(name, "")
