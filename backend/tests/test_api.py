import uuid

import main
from auth import CurrentUser
from fastapi.testclient import TestClient


client = TestClient(main.app)

SAMPLE_COMMENTS = [
    {
        "text": "I love this video, great work",
        "likes": 4,
        "author": "@a",
        "published_at": "2026-01-01T00:00:00Z",
    },
    {
        "text": "This is terrible and racist against black people",
        "likes": 1,
        "author": "@b",
        "published_at": "2026-01-02T00:00:00Z",
    },
    {
        "text": "What is this video about?",
        "likes": 0,
        "author": "@c",
        "published_at": "2026-01-03T00:00:00Z",
    },
]


def user_headers(user_id=None):
    return {
        "X-User-Id": user_id or f"test-{uuid.uuid4()}",
        "X-User-Email": "tester@example.com",
    }


def _mock_youtube(monkeypatch, comments=None):
    monkeypatch.setattr(
        main,
        "get_video_comments",
        lambda url, max_results=None: list(
            comments if comments is not None else SAMPLE_COMMENTS
        ),
    )
    monkeypatch.setattr(
        main,
        "get_video_details",
        lambda url: {
            "title": "Test video",
            "channel_title": "Test channel",
            "thumbnail": "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
            "comment_count": 12345,
        },
    )


def test_health_and_models():
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert "sentiment" in health.json()["models"]

    models = client.get("/models")
    assert models.status_code == 200
    assert "identity" in models.json()


def test_analyze_requires_valid_url(monkeypatch):
    def boom(url, max_results=None):
        raise ValueError("Invalid YouTube URL")

    monkeypatch.setattr(main, "get_video_comments", boom)
    response = client.post(
        "/analyze",
        json={"url": "not-a-url", "model": "rule_based"},
        headers=user_headers(),
    )
    assert response.status_code == 400


def test_analyze_returns_sentiment_and_identity(monkeypatch):
    _mock_youtube(monkeypatch)
    response = client.post(
        "/analyze",
        json={"url": "https://youtu.be/dQw4w9WgXcQ", "model": "rule_based"},
        headers=user_headers(),
    )
    assert response.status_code == 200
    payload = response.json()

    assert payload["total_comments"] == 3
    assert payload["saved"] is True
    assert payload["analysis_id"]
    assert payload["video_title"] == "Test video"
    assert payload["channel_title"] == "Test channel"
    assert payload["thumbnail"].endswith("maxresdefault.jpg")
    assert payload["total_video_comments"] == 12345
    assert payload["comment_order"] == "relevance"
    assert set(payload["sentiment"]["percentages"]) == {
        "positive",
        "neutral",
        "negative",
    }
    assert payload["identity"]["race"]["counts"]["black"] == 1
    assert payload["comments"][1]["identity"]["race"]["label"] == "black"
    assert payload["comments"][1]["sentiment"]["label"] == "negative"
    assert payload["positive_percentage"] is not None


def test_analyze_with_tfidf_models(monkeypatch):
    _mock_youtube(monkeypatch)
    response = client.post(
        "/analyze",
        json={"url": "https://youtu.be/dQw4w9WgXcQ", "model": "tfidf"},
        headers=user_headers(),
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["model_used"] == "tfidf"
    assert payload["identity_model_used"] == "tfidf"
    assert payload["comments"][1]["identity"]["race"]["label"] == "black"
    assert payload["comments"][1]["sentiment"]["confidence"] is not None


def test_analyze_defaults_to_tfidf(monkeypatch):
    _mock_youtube(monkeypatch)
    response = client.post(
        "/analyze",
        json={"url": "https://youtu.be/dQw4w9WgXcQ"},
        headers=user_headers(),
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["model_used"] == "tfidf"
    assert payload["identity_model_used"] == "tfidf"
    assert payload["comments"][0]["sentiment"]["confidence"] is not None


def test_invalid_url_error_includes_example(monkeypatch):
    def boom(url, max_results=None):
        raise ValueError(
            "Invalid YouTube URL. Use a full link like "
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ or "
            "https://youtu.be/dQw4w9WgXcQ."
        )

    monkeypatch.setattr(main, "get_video_comments", boom)
    response = client.post(
        "/analyze",
        json={"url": "not-a-url"},
        headers=user_headers(),
    )
    assert response.status_code == 400
    detail = response.json()["detail"]
    assert "youtube.com/watch?v=" in detail
    assert "youtu.be/" in detail


def test_anonymous_analysis_is_not_saved(monkeypatch):
    _mock_youtube(monkeypatch)
    response = client.post(
        "/analyze",
        json={"url": "https://youtu.be/dQw4w9WgXcQ", "model": "rule_based"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["saved"] is False
    assert payload["analysis_id"] is None


def test_history_is_isolated_per_user(monkeypatch):
    _mock_youtube(monkeypatch)
    owner = user_headers()
    other = user_headers()

    created = client.post(
        "/analyze",
        json={"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "model": "rule_based"},
        headers=owner,
    )
    assert created.status_code == 200
    analysis_id = created.json()["analysis_id"]

    mine = client.get("/analyses", headers=owner)
    assert mine.status_code == 200
    assert mine.json()["count"] == 1
    assert mine.json()["analyses"][0]["video_id"] == "dQw4w9WgXcQ"

    theirs = client.get("/analyses", headers=other)
    assert theirs.status_code == 200
    assert theirs.json()["count"] == 0

    detail = client.get(f"/analyses/{analysis_id}", headers=owner)
    assert detail.status_code == 200
    assert detail.json()["analysis_id"] == analysis_id
    assert detail.json()["saved"] is True

    forbidden = client.get(f"/analyses/{analysis_id}", headers=other)
    assert forbidden.status_code == 404

    deleted = client.delete(f"/analyses/{analysis_id}", headers=owner)
    assert deleted.status_code == 200
    assert client.get(f"/analyses/{analysis_id}", headers=owner).status_code == 404


def test_history_requires_auth():
    response = client.get("/analyses")
    assert response.status_code == 401


def test_current_user_dataclass():
    user = CurrentUser(id="abc", email="a@b.c")
    assert user.id == "abc"
