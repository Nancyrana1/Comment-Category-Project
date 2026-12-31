"""Deploy the CommentIQ backend to a Hugging Face Space (free ZeroGPU tier).

Usage (from the backend venv, authenticated with ``hf auth login`` or HF_TOKEN):

    python deploy_hf_space.py --models   # upload trained/ artifacts to the model repo
    python deploy_hf_space.py --code     # upload backend source + Space files
    python deploy_hf_space.py            # upload both (code last, single build)

The Space uses the Gradio SDK on ``zero-a10g`` hardware because Hugging Face
allows free personal accounts to host Gradio Spaces on ZeroGPU. Free Spaces
have a 1 GB repository storage limit, so the ~1.4 GB of trained artifacts live
in a separate public model repo (``NANCYRANA/commentiq-models``) that is
mounted read-only at ``/app/trained`` inside the Space container.

The Space also needs these settings (configure once in the Space UI or via
``HfApi.add_space_secret`` / ``add_space_variable``):

    Secrets:   YOUTUBE_API_KEY, CLERK_ISSUER, CLERK_JWKS_URL, HF_TOKEN
    Variables: ALLOW_DEV_AUTH=false
               CORS_ORIGINS=https://commentiq-app.vercel.app,https://commentiq-frontend.vercel.app,http://localhost:5173,http://127.0.0.1:5173
               PRELOAD_MODELS=1
               DATABASE_PATH=/tmp/commentiq/commentiq.db
               HF_DATA_REPO=NANCYRANA/commentiq-data
               MAX_COMMENTS_PER_REQUEST=200
               BERT_MAX_LENGTH=128
               IDENTITY_BERT_MAX_LENGTH=64
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from huggingface_hub import (
    CommitOperationAdd,
    HfApi,
    SpaceHardware,
    Volume,
    get_token,
)

BACKEND_DIR = Path(__file__).resolve().parent
SPACE_DIR = BACKEND_DIR / "hf_space"
DEFAULT_SPACE_REPO = "NANCYRANA/commentiq-api"
DEFAULT_MODELS_REPO = "NANCYRANA/commentiq-models"
DEFAULT_DATA_REPO = "NANCYRANA/commentiq-data"
SPACE_URL = "https://nancyrana-commentiq-api.hf.space"
MODEL_MOUNT_PATH = "/app/trained"

ROOT_FILES = ("main.py", "auth.py", "storage.py", "contact_email.py")
SOURCE_DIRS = ("models", "services", "utils")
EXTRA_FILES = ("data/raw_comments.csv",)

LFS_GITATTRIBUTES = (
    "*.keras filter=lfs diff=lfs merge=lfs -text\n"
    "*.pkl filter=lfs diff=lfs merge=lfs -text\n"
    "*.pickle filter=lfs diff=lfs merge=lfs -text\n"
    "*.h5 filter=lfs diff=lfs merge=lfs -text\n"
    "*.pt filter=lfs diff=lfs merge=lfs -text\n"
    "*.pth filter=lfs diff=lfs merge=lfs -text\n"
    "*.safetensors filter=lfs diff=lfs merge=lfs -text\n"
)


def _token() -> str:
    token = os.getenv("HF_TOKEN") or get_token()
    if not token:
        raise SystemExit("Not logged in. Run `hf auth login` or set HF_TOKEN.")
    return token


def _space_volumes(api: HfApi, space_repo: str) -> list[dict]:
    """Return the Space's configured volumes (also works while it sleeps)."""
    from huggingface_hub.utils import get_session

    session = get_session()
    response = session.get(
        f"https://huggingface.co/api/spaces/{space_repo}",
        headers={"Authorization": f"Bearer {api.token}"},
    )
    response.raise_for_status()
    runtime = response.json().get("runtime") or {}
    return runtime.get("volumes") or []


def ensure_repos(
    api: HfApi, space_repo: str, models_repo: str, data_repo: str
) -> None:
    if not api.repo_exists(space_repo, repo_type="space"):
        api.create_repo(
            space_repo,
            repo_type="space",
            space_sdk="gradio",
            space_hardware=SpaceHardware.ZERO_A10G,
            private=False,
        )
        print(f"Created Space {space_repo} on zero-a10g hardware")
    else:
        print(f"Space {space_repo} already exists")

    api.create_repo(models_repo, repo_type="model", private=False, exist_ok=True)
    print(f"Public model repo ready: {models_repo}")

    api.create_repo(data_repo, repo_type="dataset", private=True, exist_ok=True)
    print(f"Private history dataset ready: {data_repo}")

    volumes = _space_volumes(api, space_repo)
    mounted = any(
        volume.get("source") == models_repo
        and volume.get("mountPath") == MODEL_MOUNT_PATH
        for volume in volumes
    )
    if not mounted:
        api.set_space_volumes(
            space_repo,
            [
                Volume(
                    type="model",
                    source=models_repo,
                    mount_path=MODEL_MOUNT_PATH,
                    read_only=True,
                )
            ],
        )
        print(f"Mounted {models_repo} at {MODEL_MOUNT_PATH}")
    else:
        print(f"Model volume already mounted at {MODEL_MOUNT_PATH}")


def sync_models(api: HfApi, models_repo: str) -> None:
    trained = BACKEND_DIR / "trained"
    if not trained.is_dir():
        raise SystemExit(f"Missing trained artifacts: {trained}")

    # Make sure large weights use LFS rather than regular git objects.
    gitattributes = CommitOperationAdd(
        path_in_repo=".gitattributes",
        path_or_fileobj=LFS_GITATTRIBUTES.encode("utf-8"),
    )
    api.create_commit(
        repo_id=models_repo,
        repo_type="model",
        operations=[gitattributes],
        commit_message="Track model artifacts with LFS",
    )

    files = [path for path in trained.rglob("*") if path.is_file()]
    total_mb = sum(path.stat().st_size for path in files) / (1024 * 1024)
    print(f"Uploading {len(files)} artifacts ({total_mb:.1f} MB) to {models_repo} ...")
    # upload_folder handles the file list, LFS detection and progress retries.
    commit = api.upload_folder(
        folder_path=str(trained),
        path_in_repo="",
        repo_id=models_repo,
        repo_type="model",
        commit_message="Upload CommentIQ trained artifacts",
        ignore_patterns=["__pycache__", "*.pyc", ".DS_Store"],
    )
    print(f"Models uploaded: {commit.commit_url}")


def _code_operations(backend_dir: Path, space_dir: Path) -> list[CommitOperationAdd]:
    operations: list[CommitOperationAdd] = []
    seen: set[str] = set()

    def add(local: Path, remote: str) -> None:
        if remote in seen:
            return
        seen.add(remote)
        operations.append(
            CommitOperationAdd(path_in_repo=remote, path_or_fileobj=str(local))
        )

    for name in ROOT_FILES:
        add(backend_dir / name, name)
    for dirname in SOURCE_DIRS:
        for path in sorted((backend_dir / dirname).rglob("*.py")):
            if "__pycache__" in path.parts:
                continue
            add(path, path.relative_to(backend_dir).as_posix())
    for name in EXTRA_FILES:
        path = backend_dir / name
        if path.is_file():
            add(path, name)
    for path in sorted(space_dir.iterdir()):
        if path.is_file():
            add(path, path.name)
    return operations


def sync_code(api: HfApi, space_repo: str) -> None:
    operations = _code_operations(BACKEND_DIR, SPACE_DIR)
    total_kb = sum(Path(op.path_or_fileobj).stat().st_size for op in operations) / 1024
    print(f"Uploading {len(operations)} source/Space files ({total_kb:.0f} KB) ...")
    commit = api.create_commit(
        repo_id=space_repo,
        repo_type="space",
        operations=operations,
        commit_message="Deploy CommentIQ FastAPI backend to Hugging Face Space",
    )
    print(f"Code uploaded: {commit.commit_url}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", action="store_true", help="upload trained/ only")
    parser.add_argument("--code", action="store_true", help="upload code/Space files only")
    parser.add_argument("--space-repo", default=DEFAULT_SPACE_REPO)
    parser.add_argument("--models-repo", default=DEFAULT_MODELS_REPO)
    parser.add_argument("--data-repo", default=DEFAULT_DATA_REPO)
    args = parser.parse_args()

    token = _token()
    api = HfApi(token=token)
    ensure_repos(api, args.space_repo, args.models_repo, args.data_repo)

    upload_models = args.models or not args.code
    upload_code = args.code or not args.models

    if upload_models:
        sync_models(api, args.models_repo)
    if upload_code:
        sync_code(api, args.space_repo)

    print(f"Space: {SPACE_URL}")
    print("Watch the build/startup at https://huggingface.co/spaces/" + args.space_repo)
    return 0


if __name__ == "__main__":
    sys.exit(main())
