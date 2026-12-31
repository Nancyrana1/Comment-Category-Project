from __future__ import annotations

import contextlib
import os
import threading
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from auth import CurrentUser, get_current_user, optional_current_user
from models.identity_model import (
    available_identity_models,
    predict_identity,
    summarize_identity,
)
from services.youtube.youtube_service import (
    get_video_comments,
    get_video_details,
    get_video_id,
)
from storage import (
    delete_analysis,
    get_analysis,
    init_db,
    list_analyses,
    save_analysis,
    upsert_user,
)
from utils.comment_report import build_comment_report

SENTIMENTS = ("positive", "neutral", "negative")

# LSTM/BERT inference is memory hungry and not safe to run concurrently in this
# process. Serialize heavy model calls while leaving YouTube fetching parallel.
_HEAVY_MODEL_LOCK = threading.Lock()


def _cors_origins() -> list[str]:
    configured = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    return [origin.strip() for origin in configured.split(",") if origin.strip()]


app = FastAPI(title="CommentIQ API", version="2.0.0")

_origins = _cors_origins()
_wildcard = "*" in _origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _wildcard else _origins,
    allow_credentials=not _wildcard,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


class ContactForm(BaseModel):
    name: str
    email: str
    message: str


class AnalyzeRequest(BaseModel):
    url: str
    model: Literal["rule_based", "tfidf", "lstm", "bert"] = "tfidf"


def _sentiment_summary(results: list[dict]) -> tuple[dict[str, int], dict[str, float]]:
    labels = [result["label"] for result in results]
    total = len(labels)
    counts = {sentiment: labels.count(sentiment) for sentiment in SENTIMENTS}
    percentages = {
        sentiment: round(count / total * 100, 1) if total else 0.0
        for sentiment, count in counts.items()
    }
    if total:
        rounding_remainder = round(100.0 - sum(percentages.values()), 1)
        most_common = max(counts, key=counts.get)
        percentages[most_common] = round(
            percentages[most_common] + rounding_remainder, 1
        )
    return counts, percentages


def _sentiment_predictions(texts: list[str], likes: list[int], model: str) -> list[dict]:
    if model == "tfidf":
        try:
            from models.tfidf_model import predict as tfidf_predict

            return tfidf_predict(texts, likes)
        except Exception:  # noqa: BLE001 - treat any artifact failure as unavailable
            raise HTTPException(
                status_code=503,
                detail=(
                    "TF-IDF is not trained yet. Add human-labeled sentiment data "
                    "and run scripts/train_all.py."
                ),
            ) from None
    if model == "lstm":
        try:
            from models.lstm_model import predict as lstm_predict

            return lstm_predict(texts, likes)
        except Exception as error:  # noqa: BLE001
            raise HTTPException(status_code=503, detail=str(error)) from error
    if model == "bert":
        try:
            from models.bert_model import predict as bert_predict

            return bert_predict(texts, likes)
        except Exception as error:  # noqa: BLE001
            raise HTTPException(status_code=503, detail=str(error)) from error

    from utils.comment_report import classify_comment

    return [
        {
            "label": classification["sentiment"],
            "negative_topics": classification["negative_topics"],
        }
        for classification in (classify_comment(text) for text in texts)
    ]


def _model_availability() -> dict:
    trained = Path(__file__).resolve().parent / "trained"
    return {
        "sentiment": {
            "rule_based": True,
            "tfidf": (trained / "tfidf_vectorizer.pkl").exists()
            and (trained / "tfidf_classifier.pkl").exists(),
            "lstm": (trained / "lstm_model.keras").exists(),
            "bert": (trained / "bert_model" / "config.json").exists(),
        },
        "identity": available_identity_models(),
    }


@app.post("/contact")
def submit_contact(form: ContactForm):
    print("New message received:")
    print(form)
    email_sent = False
    if os.getenv("SMTP_USER", "").strip() and os.getenv("SMTP_PASSWORD", "").strip():
        try:
            from contact_email import send_contact_email

            send_contact_email(form.name, form.email, form.message)
            email_sent = True
        except Exception as error:  # noqa: BLE001 - never drop a contact submission
            print(f"Contact email failed: {error}")
    return {"message": "Form submitted successfully", "email_sent": email_sent}


def _max_comments() -> int:
    try:
        requested = int(os.getenv("MAX_COMMENTS_PER_REQUEST", "200"))
    except ValueError:
        requested = 200
    return max(1, min(requested, 500))


@app.get("/comments/{video_id}")
def fetch_comments(video_id: str):
    try:
        comments = get_video_comments(f"https://www.youtube.com/watch?v={video_id}")
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"total_comments": len(comments), "comments": comments}


@app.get("/")
def home():
    return {"message": "Backend running", "version": "2.0.0"}


@app.get("/health")
def health():
    return {"status": "ok", "models": _model_availability()}


@app.get("/models")
def models():
    return _model_availability()


@app.get("/report")
def get_report():
    comments_path = Path(__file__).resolve().parent / "data" / "raw_comments.csv"
    return build_comment_report(comments_path)


@app.post("/analyze")
def analyze(body: AnalyzeRequest, user: CurrentUser | None = Depends(optional_current_user)):
    try:
        comments = get_video_comments(body.url, max_results=_max_comments())
        video_id = get_video_id(body.url)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    if not comments:
        raise HTTPException(status_code=422, detail="No comments were found for this video.")

    texts = [comment["text"] for comment in comments]
    likes = [comment.get("likes", 0) for comment in comments]

    heavy = body.model in {"lstm", "bert"}
    with _HEAVY_MODEL_LOCK if heavy else contextlib.nullcontext():
        sentiment_results = _sentiment_predictions(texts, likes, body.model)
        counts, percentages = _sentiment_summary(sentiment_results)
        sentiment_labels = [result["label"] for result in sentiment_results]

        identity_rows, identity_model_used = predict_identity(texts, body.model)
        identity_summary = summarize_identity(identity_rows, sentiment_labels)

    details = get_video_details(body.url)
    video_title = details.get("title") or "YouTube video"
    thumbnail = details.get("thumbnail") or (
        f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    )
    total_video_comments = details.get("comment_count")

    comment_payload = []
    for index, comment in enumerate(comments):
        sentiment = sentiment_results[index]
        identity = identity_rows[index]
        comment_payload.append(
            {
                "text": texts[index],
                "author": comment.get("author"),
                "likes": likes[index],
                "published_at": comment.get("published_at"),
                "sentiment": {
                    "label": sentiment["label"],
                    "confidence": sentiment.get("confidence"),
                },
                "identity": {
                    dimension: {
                        "label": value.get("label", "none"),
                        "confidence": value.get("confidence"),
                        "method": value.get("method"),
                    }
                    for dimension, value in identity.items()
                },
                # Legacy fields kept for older clients.
                "label": sentiment["label"],
                "confidence": sentiment.get("confidence"),
                "negative_topics": sentiment.get("negative_topics", []),
            }
        )

    result = {
        "total_comments": len(texts),
        "video_id": video_id,
        "video_url": body.url,
        "video_title": video_title,
        "channel_title": details.get("channel_title"),
        "thumbnail": thumbnail,
        "total_video_comments": total_video_comments,
        "comment_order": "relevance",
        "model_used": body.model,
        "identity_model_used": identity_model_used,
        "analysis_method": "rule_based" if body.model == "rule_based" else "trained_model",
        "sentiment": {
            "counts": counts,
            "percentages": percentages,
        },
        "identity": identity_summary,
        "comments": comment_payload,
        # Legacy summary fields.
        "positive_percentage": percentages["positive"],
        "neutral_percentage": percentages["neutral"],
        "negative_percentage": percentages["negative"],
    }

    try:
        if user is None:
            result["analysis_id"] = None
            result["saved"] = False
            result["save_hint"] = "Sign in to save this video to your personal space."
            return result
        upsert_user(user.id, user.email)
        analysis_id = save_analysis(user.id, result, video_title=video_title)
        result["analysis_id"] = analysis_id
        result["saved"] = True
    except Exception as error:  # noqa: BLE001 - never lose a completed analysis
        print(f"Could not persist analysis: {error}")
        result["analysis_id"] = None
        result["saved"] = False
        result["storage_error"] = str(error)

    return result


@app.get("/analyses")
def my_analyses(user: CurrentUser = Depends(get_current_user)):
    analyses = list_analyses(user.id)
    return {"count": len(analyses), "analyses": analyses}


@app.get("/analyses/{analysis_id}")
def my_analysis(analysis_id: str, user: CurrentUser = Depends(get_current_user)):
    analysis = get_analysis(user.id, analysis_id)
    if analysis is None:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    return analysis


@app.delete("/analyses/{analysis_id}")
def remove_analysis(analysis_id: str, user: CurrentUser = Depends(get_current_user)):
    if not delete_analysis(user.id, analysis_id):
        raise HTTPException(status_code=404, detail="Analysis not found.")
    return {"deleted": True, "analysis_id": analysis_id}
