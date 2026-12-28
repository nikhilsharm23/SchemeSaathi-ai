"""Copy local session files into PostgreSQL without overwriting existing rows."""
import argparse
import json
import re
from pathlib import Path

from ..config import DATA, env
from .postgres_store import PostgresStore


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=DATA / "store")
    parser.add_argument("--apply", action="store_true", help="Write missing rows to DATABASE_URL")
    args = parser.parse_args()
    records = []
    for path in sorted(args.directory.glob("*.json")):
        if not re.fullmatch(r"[0-9a-f]{64}", path.stem):
            raise ValueError(f"Unexpected session filename: {path.name}")
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or not all(isinstance(data.get(k), dict) for k in ("profiles", "saved", "results")):
            raise ValueError(f"Invalid session data in {path.name}")
        records.append((path.stem, data))
    if not args.apply:
        print(f"Found {len(records)} session files. Use --apply to import missing rows.")
        return
    from psycopg.types.json import Jsonb
    database = PostgresStore(env("DATABASE_URL"))
    database.ensure_schema()
    inserted = 0
    with database.connect() as conn:
        for key, data in records:
            cursor = conn.execute(
                "INSERT INTO session_data (session_id, data) VALUES (%s, %s) "
                "ON CONFLICT (session_id) DO NOTHING", (key, Jsonb(data)))
            inserted += cursor.rowcount
    print(f"Imported {inserted} sessions; skipped {len(records) - inserted} existing sessions.")


if __name__ == "__main__":
    main()
