"""Stash Discovery session journal. No credentials or media paths stored."""
from pathlib import Path
import json
import os
import re
import sqlite3
import sys
import time

DB = Path(__file__).resolve().parents[2] / "discovery-sessions.sqlite3"
DAY = 86400


def operation(args, db_path=DB):
    action = args.get("action")
    now = int(time.time())
    if action == "summary":
        days = int(args["days"])
        if days not in (7, 30, 90, 365, 400):
            raise ValueError()
        if not db_path.exists():
            return {"items": []}
        # Only aggregate per-scene usage is returned.
        db = sqlite3.connect(db_path.as_uri() + "?mode=ro", uri=True, timeout=8)
        try:
            rows = db.execute("""
                SELECT scene, COUNT(*), SUM(seconds),
                       SUM(CASE WHEN seconds >= CASE WHEN duration < 300
                              THEN 0.8*duration ELSE 300 END THEN 1 ELSE 0 END)
                FROM sessions WHERE started >= ? GROUP BY scene
            """, (now - days * DAY,))
            result = {"items": list(rows)}
            if args.get("timeline") is True:
                result["dates"] = list(db.execute("""
                    SELECT scene, CAST(started / 86400 AS INTEGER), COUNT(*)
                    FROM sessions WHERE started >= ? AND seconds >=
                      CASE WHEN duration < 300 THEN 0.8*duration ELSE 300 END
                    GROUP BY 1, 2
                """, (now - days * DAY,)))
            return result
        finally:
            db.close()
    if action != "record":
        raise ValueError()
    token, scene = str(args["session"]), str(args["scene"])
    if not re.fullmatch("[a-f0-9]{32}", token) or not re.fullmatch("[1-9][0-9]{0,15}", scene):
        raise ValueError()
    seconds = int(args["seconds"])
    duration = float(args["duration"])
    if not (0 < seconds <= 7 * DAY and 0 < duration <= 7 * DAY):
        raise ValueError()
    os.umask(0o077)
    db = sqlite3.connect(db_path, timeout=8)
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS sessions(
                id TEXT PRIMARY KEY, scene TEXT NOT NULL, started INTEGER NOT NULL,
                updated INTEGER NOT NULL, seconds INTEGER NOT NULL, duration REAL NOT NULL)""")
            db.execute("CREATE INDEX IF NOT EXISTS session_age ON sessions(started)")
            db.execute("DELETE FROM sessions WHERE started < ?", (now - 400 * DAY,))
            db.execute("""INSERT INTO sessions VALUES (?,?,?,?,?,?)
                ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,
                seconds=excluded.seconds, duration=excluded.duration
                WHERE sessions.scene=excluded.scene AND excluded.seconds>sessions.seconds""",
                       (token, scene, now-seconds, now, seconds, duration))
        return {"ok": True}
    finally:
        db.close()


if __name__ == "__main__":
    try:
        result = operation(json.load(sys.stdin)["args"])
        print(json.dumps({"output": json.dumps(result)}))
    except Exception:
        print(json.dumps({"error": "Discovery session operation failed"}))
