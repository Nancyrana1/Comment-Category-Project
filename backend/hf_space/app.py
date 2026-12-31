"""Hugging Face Space entry point for the CommentIQ FastAPI backend.

The Space uses the Gradio SDK because Hugging Face only allows free personal
accounts to run Gradio Spaces on ZeroGPU hardware. ``app.py`` therefore starts
uvicorn itself on port 7860; the unused ``@spaces.GPU`` probe satisfies
ZeroGPU's startup detection without consuming GPU quota.

Layout inside the container:
    /app (repo root)   backend source
    /app/trained       read-only model volume (NANCYRANA/commentiq-models)
    DATABASE_PATH      SQLite database (default ``/tmp/commentiq/commentiq.db``)
    HF_DATA_REPO       private dataset repo used to persist the SQLite file
"""

from __future__ import annotations

import hashlib
import os
import shutil
import sqlite3
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(
    os.environ.setdefault("DATABASE_PATH", "/tmp/commentiq/commentiq.db")
)
DATA_REPO = os.environ.setdefault("HF_DATA_REPO", "NANCYRANA/commentiq-data")
DB_FILENAME = "commentiq.db"
HF_TOKEN = os.getenv("HF_TOKEN") or os.getenv("HUGGING_FACE_HUB_TOKEN")
SNAPSHOT_PATH = Path("/tmp/commentiq/commentiq.snapshot.db")

os.environ.setdefault(
    "CORS_ORIGINS",
    "https://commentiq-app.vercel.app,https://commentiq-frontend.vercel.app,http://localhost:5173,http://127.0.0.1:5173",
)
os.environ.setdefault("ALLOW_DEV_AUTH", "false")
os.environ.setdefault("MAX_COMMENTS_PER_REQUEST", "200")
os.environ.setdefault("BERT_MAX_LENGTH", "128")
os.environ.setdefault("IDENTITY_BERT_MAX_LENGTH", "64")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("HF_HOME", "/tmp/hf")
os.environ.setdefault("PRELOAD_MODELS", "1")

import spaces  # noqa: E402  (installed by the ZeroGPU runtime)
import uvicorn  # noqa: E402
from starlette.concurrency import run_in_threadpool  # noqa: E402


@spaces.GPU
def _zerogpu_startup_probe() -> str:
    """Never called; ZeroGPU requires at least one @spaces.GPU function."""
    return "ok"


_BACKUP_LOCK = threading.Lock()
_LAST_HASH: str | None = None


def _file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def restore_db() -> None:
    """Restore the latest SQLite file from the private HF dataset repo."""
    global _LAST_HASH
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not HF_TOKEN:
        print("SQLite restore skipped: HF_TOKEN is not configured", flush=True)
        return
    temp_dir = tempfile.mkdtemp(prefix="commentiq-restore-")
    try:
        from huggingface_hub import hf_hub_download

        downloaded = hf_hub_download(
            repo_id=DATA_REPO,
            repo_type="dataset",
            filename=DB_FILENAME,
            token=HF_TOKEN,
            local_dir=temp_dir,
            force_download=True,
        )
        shutil.copyfile(downloaded, DB_PATH)
        _LAST_HASH = _file_sha256(DB_PATH)
        print(f"Restored SQLite history from {DATA_REPO}", flush=True)
    except Exception as error:  # noqa: BLE001 - start fresh when no backup exists
        print(
            "SQLite restore skipped: "
            f"{type(error).__name__}: {str(error)[:200]}",
            flush=True,
        )
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


def backup_db() -> None:
    """Upload a consistent SQLite snapshot when the database changed."""
    global _LAST_HASH
    if not HF_TOKEN:
        return
    with _BACKUP_LOCK:
        if not DB_PATH.exists():
            return
        try:
            SNAPSHOT_PATH.parent.mkdir(parents=True, exist_ok=True)
            SNAPSHOT_PATH.unlink(missing_ok=True)
            with sqlite3.connect(DB_PATH, timeout=30) as source:
                with sqlite3.connect(SNAPSHOT_PATH) as target:
                    source.backup(target)
            digest = _file_sha256(SNAPSHOT_PATH)
            if digest == _LAST_HASH:
                return
            from huggingface_hub import HfApi

            HfApi(token=HF_TOKEN).upload_file(
                path_or_fileobj=str(SNAPSHOT_PATH),
                path_in_repo=DB_FILENAME,
                repo_id=DATA_REPO,
                repo_type="dataset",
                commit_message="Update CommentIQ SQLite history",
            )
            _LAST_HASH = digest
            print(f"Backed up SQLite history to {DATA_REPO}", flush=True)
        except Exception as error:  # noqa: BLE001 - never fail the API request
            print(
                "SQLite backup failed: "
                f"{type(error).__name__}: {str(error)[:200]}",
                flush=True,
            )


def _report_zerogpu_startup() -> None:
    """Send ZeroGPU's startup report before heavy model warmup.

    The stock Gradio runtime does this inside ``gradio``'s ``start_server``.
    Because this Space runs FastAPI directly via uvicorn, we send the report
    ourselves; otherwise ZeroGPU times out with
    ``No @spaces.GPU function detected during startup``.
    """
    try:
        from spaces.zero.lifecycle import zerogpu_startup

        zerogpu_startup()
        print("ZeroGPU startup report sent", flush=True)
    except Exception as error:  # noqa: BLE001 - keep local/test runs usable
        print(
            "ZeroGPU startup report failed: "
            f"{type(error).__name__}: {str(error)[:200]}",
            flush=True,
        )


def build_app():
    """Report ZeroGPU startup, restore history, warm models, return app."""
    _report_zerogpu_startup()
    restore_db()
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    if os.getenv("PRELOAD_MODELS", "1").lower() not in {"0", "false", "no"}:
        from models.warmup import warm_models

        warm_models()

    from main import app as fastapi_app

    @fastapi_app.middleware("http")
    async def persist_history_after_writes(request, call_next):
        response = await call_next(request)
        path = request.url.path
        if request.method != "GET" and (
            path == "/analyze" or path.startswith("/analyses") or path == "/contact"
        ):
            await run_in_threadpool(backup_db)
        return response

    return fastapi_app


if __name__ == "__main__":
    port = int(
        os.environ.get("PORT") or os.environ.get("GRADIO_SERVER_PORT") or "7860"
    )
    print(f"Starting CommentIQ API on 0.0.0.0:{port}", flush=True)
    uvicorn.run(build_app(), host="0.0.0.0", port=port)
