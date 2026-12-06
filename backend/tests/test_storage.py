import pytest

from storage import (
    delete_analysis,
    get_analysis,
    init_db,
    list_analyses,
    save_analysis,
    upsert_user,
)


@pytest.fixture()
def database(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "commentiq-test.db"))
    init_db()
    return tmp_path


def test_saved_analysis_round_trip(database):
    upsert_user("user-a", "a@example.com")
    payload = {
        "total_comments": 2,
        "video_id": "abc123",
        "video_url": "https://www.youtube.com/watch?v=abc123",
        "video_title": "Test video",
        "model_used": "tfidf",
        "identity_model_used": "tfidf",
        "sentiment": {"counts": {"positive": 1, "neutral": 1, "negative": 0}},
        "comments": [
            {"text": "great", "sentiment": {"label": "positive"}},
            {"text": "ok", "sentiment": {"label": "neutral"}},
        ],
    }

    analysis_id = save_analysis("user-a", payload, video_title="Test video")
    listed = list_analyses("user-a")
    assert len(listed) == 1
    assert listed[0]["id"] == analysis_id
    assert listed[0]["video_title"] == "Test video"

    saved = get_analysis("user-a", analysis_id)
    assert saved is not None
    assert saved["analysis_id"] == analysis_id
    assert saved["saved"] is True
    assert saved["comments"] == payload["comments"]

    assert get_analysis("user-b", analysis_id) is None
    assert delete_analysis("user-a", analysis_id) is True
    assert get_analysis("user-a", analysis_id) is None
    assert list_analyses("user-a") == []


def test_list_is_scoped_to_one_user(database):
    upsert_user("user-a")
    upsert_user("user-b")
    save_analysis("user-a", {"total_comments": 1, "video_id": "a"})
    save_analysis("user-b", {"total_comments": 1, "video_id": "b"})

    assert [item["video_id"] for item in list_analyses("user-a")] == ["a"]
    assert [item["video_id"] for item in list_analyses("user-b")] == ["b"]
