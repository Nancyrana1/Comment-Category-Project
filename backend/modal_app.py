"""Modal deployment for the CommentIQ FastAPI backend.

Deploy (from the repository root, using the backend venv):
    backend\\venv\\Scripts\\modal.exe deploy backend\\modal_app.py

Runtime layout inside the container:
    /app            backend source (baked into the image)
    /app/trained    Modal Volume ``commentiq-models`` (all model artifacts)
    /app/data       Modal Volume ``commentiq-data`` (SQLite history)

Secrets come from the Modal secret ``commentiq-secrets``.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import modal

APP_NAME = "commentiq-api"
BACKEND_DIR = Path(__file__).resolve().parent

app = modal.App(APP_NAME)

models_volume = modal.Volume.from_name("commentiq-models", create_if_missing=True)
data_volume = modal.Volume.from_name("commentiq-data", create_if_missing=True)

CORS_ORIGINS = (
    "https://commentiq-frontend.vercel.app,"
    "http://localhost:5173,"
    "http://127.0.0.1:5173"
)

# Exact versions used to train and validate the artifacts locally.
# Pickled TF-IDF models and Keras/Hugging Face checkpoints must be loaded with
# the same library versions to keep predictions identical.
IMAGE = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("libgomp1")
    .pip_install(
        "torch==2.15.0",
        index_url="https://download.pytorch.org/whl/cpu",
    )
    .pip_install(
        # API
        "fastapi==0.165.0",
        "uvicorn[standard]==0.54.0",
        "python-dotenv==1.2.4",
        "pydantic==2.14.3",
        "PyJWT[crypto]==2.15.1",
        "modal==1.7.0",
        # YouTube
        "google-api-python-client==2.195.0",
        # Data / ML (training versions)
        "numpy==2.5.5",
        "scipy==1.18.1",
        "scikit-learn==1.9.1",
        "pandas==3.1.1",
        "joblib==1.6.0",
        # Text
        "emoji==2.16.0",
        "regex==2026.11.19",
        # Transformers / BERT
        "transformers==5.23.0",
        "huggingface_hub==2.4.0",
        "tokenizers==0.23.3",
        "safetensors==0.8.0",
        "accelerate==1.16.0",
        # TensorFlow / Keras (LSTM)
        "tensorflow-cpu==2.21.0",
        "keras==3.15.1",
    )
    .env(
        {
            "PYTHONPATH": "/app",
            "CORS_ORIGINS": CORS_ORIGINS,
            "ALLOW_DEV_AUTH": "false",
            "DATABASE_PATH": "/app/data/commentiq.db",
            "TF_CPP_MIN_LOG_LEVEL": "2",
            "TOKENIZERS_PARALLELISM": "false",
            "HF_HOME": "/tmp/hf",
            "PRELOAD_MODELS": "1",
            "MAX_COMMENTS_PER_REQUEST": "200",
            "BERT_MAX_LENGTH": "128",
            "IDENTITY_BERT_MAX_LENGTH": "64",
        }
    )
    .add_local_dir(
        BACKEND_DIR,
        "/app",
        copy=True,
        ignore=[
            "venv",
            "trained",
            "data",
            "tests",
            "scripts",
            ".env",
            ".env.example",
            "requirements.txt",
            "TRAINING.md",
            "__pycache__",
            "**/__pycache__",
            "**/*.pyc",
            ".pytest_cache",
        ],
    )
)

FUNCTION_KWARGS = dict(
    image=IMAGE,
    secrets=[modal.Secret.from_name("commentiq-secrets")],
    volumes={
        "/app/trained": models_volume,
        "/app/data": data_volume,
    },
    cpu=2.0,
    memory=4096,
    timeout=900,
    startup_timeout=900,
    scaledown_window=180,
    min_containers=0,
    max_containers=1,
    include_source=False,
)


@app.function(**FUNCTION_KWARGS)
@modal.concurrent(max_inputs=4)
@modal.asgi_app(label="commentiq-api")
def api():
    """Load models once at container start, then serve the FastAPI app."""
    sys.path.insert(0, "/app")

    if os.getenv("PRELOAD_MODELS", "1").lower() not in {"0", "false", "no"}:
        from models.warmup import warm_models

        warm_models()

    from main import app as fastapi_app
    from starlette.concurrency import run_in_threadpool

    @fastapi_app.middleware("http")
    async def commit_volume_after_writes(request, call_next):
        response = await call_next(request)
        path = request.url.path
        if request.method != "GET" and (
            path == "/analyze" or path.startswith("/analyses") or path == "/contact"
        ):
            try:
                await run_in_threadpool(data_volume.commit)
            except Exception as error:  # noqa: BLE001 - never fail the request
                print(f"data volume commit failed: {error}", flush=True)
        return response

    return fastapi_app


@app.function(**FUNCTION_KWARGS)
def predict_texts(texts: list[str], likes: list[int], model: str) -> dict:
    """Internal parity-check function used by ``modal run``."""
    sys.path.insert(0, "/app")

    from main import _sentiment_predictions, predict_identity

    sentiment = _sentiment_predictions(texts, likes, model)
    identity_rows, identity_model_used = predict_identity(texts, model)
    return {
        "sentiment": sentiment,
        "identity": identity_rows,
        "identity_model_used": identity_model_used,
    }


# Sample comments covering English, Hinglish, Devanagari, emoji and identity terms.
SAMPLE_TEXT = [
    "yeah bhai mast video hai yaar 🔥🔥",
    "बहुत बढ़िया वीडियो है, क्या बात है 👌",
    "bakwas video, bilkul faltu time waste kiya 😡",
    "This video is amazing, thank you so much ❤️",
    "I hate this terrible video, worst ever",
    "Achha video hai but audio thoda slow tha",
    "musalman bhaiyon ke liye ek accha message hai",
    "black lives matter, support our community",
    "मुझे यह वीडियो बहुत पसंद आया 😍",
    "Waste of time, bekar channel",
    "Women should be respected and given equal rights",
    "People with disability need better accessibility",
]
SAMPLE_LIKES = [10, 2, 0, 5, 0, 1, 3, 0, 7, 0, 4, 2]


@app.local_entrypoint()
def verify_parity():
    """Compare local predictions with the deployed Modal container."""
    import json

    sys.path.insert(0, str(BACKEND_DIR))

    import main as local_main

    report = {}
    for model in ("rule_based", "tfidf", "lstm", "bert"):
        local_sentiment = local_main._sentiment_predictions(
            SAMPLE_TEXT, SAMPLE_LIKES, model
        )
        local_identity, local_identity_model = local_main.predict_identity(
            SAMPLE_TEXT, model
        )
        remote = predict_texts.remote(SAMPLE_TEXT, SAMPLE_LIKES, model)

        sentiment_label_diffs = []
        sentiment_confidence_diffs = []
        for index, (local, other) in enumerate(
            zip(local_sentiment, remote["sentiment"])
        ):
            if local.get("label") != other.get("label"):
                sentiment_label_diffs.append(
                    {
                        "index": index,
                        "text": SAMPLE_TEXT[index],
                        "local": local.get("label"),
                        "remote": other.get("label"),
                    }
                )
            if local.get("confidence") is not None and other.get("confidence") is not None:
                sentiment_confidence_diffs.append(
                    abs(float(local["confidence"]) - float(other["confidence"]))
                )

        identity_label_diffs = []
        for index, (local_row, remote_row) in enumerate(
            zip(local_identity, remote["identity"])
        ):
            for dimension in ("race", "religion", "gender", "disability"):
                local_value = (local_row.get(dimension) or {}).get("label")
                remote_value = (remote_row.get(dimension) or {}).get("label")
                if local_value != remote_value:
                    identity_label_diffs.append(
                        {
                            "index": index,
                            "text": SAMPLE_TEXT[index],
                            "dimension": dimension,
                            "local": local_value,
                            "remote": remote_value,
                        }
                    )

        report[model] = {
            "identity_model_local": local_identity_model,
            "identity_model_remote": remote["identity_model_used"],
            "sentiment_label_diffs": sentiment_label_diffs,
            "sentiment_max_confidence_diff": round(
                max(sentiment_confidence_diffs or [0.0]), 6
            ),
            "identity_label_diffs": identity_label_diffs,
        }

    print(json.dumps(report, ensure_ascii=False, indent=2))
