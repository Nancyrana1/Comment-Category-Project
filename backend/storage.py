"""SQLite persistence for CommentIQ user spaces and saved analyses."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "data" / "commentiq.db"


def database_path() -> Path:
    configured = os.getenv("DATABASE_PATH")
    return Path(configured) if configured else DEFAULT_DB_PATH


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _connect() -> sqlite3.Connection:
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=30)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    with _connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                video_id TEXT,
                video_url TEXT,
                video_title TEXT,
                model TEXT,
                identity_model TEXT,
                total_comments INTEGER,
                result_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_analyses_user_created
            ON analyses (user_id, created_at DESC)
            """
        )
        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_analyses_video
            ON analyses (user_id, video_id)
            """
        )


def upsert_user(user_id: str, email: str | None = None) -> None:
    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO users (id, email, created_at)
            VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET email = COALESCE(excluded.email, users.email)
            """,
            (user_id, email, _now()),
        )


def save_analysis(
    user_id: str,
    result: dict[str, Any],
    video_title: str | None = None,
) -> str:
    analysis_id = str(uuid.uuid4())
    payload = dict(result)
    payload.setdefault("analysis_id", analysis_id)
    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO analyses (
                id, user_id, video_id, video_url, video_title, model,
                identity_model, total_comments, result_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                analysis_id,
                user_id,
                result.get("video_id"),
                result.get("video_url"),
                video_title or result.get("video_title"),
                result.get("model_used"),
                result.get("identity_model_used"),
                result.get("total_comments", 0),
                json.dumps(payload, ensure_ascii=False),
                _now(),
            ),
        )
    return analysis_id


def list_analyses(user_id: str, limit: int = 100) -> list[dict[str, Any]]:
    with _connect() as connection:
        rows = connection.execute(
            """
            SELECT id, video_id, video_url, video_title, model, identity_model,
                   total_comments, created_at
            FROM analyses
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, max(1, min(limit, 500))),
        ).fetchall()
    return [dict(row) for row in rows]


def get_analysis(user_id: str, analysis_id: str) -> dict[str, Any] | None:
    with _connect() as connection:
        row = connection.execute(
            """
            SELECT result_json FROM analyses
            WHERE user_id = ? AND id = ?
            """,
            (user_id, analysis_id),
        ).fetchone()
    if row is None:
        return None
    payload = json.loads(row["result_json"])
    payload["analysis_id"] = analysis_id
    payload["saved"] = True
    return payload


def delete_analysis(user_id: str, analysis_id: str) -> bool:
    with _connect() as connection:
        cursor = connection.execute(
            "DELETE FROM analyses WHERE user_id = ? AND id = ?",
            (user_id, analysis_id),
        )
        return cursor.rowcount > 0


def count_analyses(user_id: str) -> int:
    with _connect() as connection:
        row = connection.execute(
            "SELECT COUNT(*) AS count FROM analyses WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    return int(row["count"]) if row else 0
