import pytest

from models.identity_model import (
    detect_language,
    predict_identity,
    rule_predict,
    summarize_identity,
)


@pytest.mark.parametrize(
    "text,expected",
    [
        ("Why are black people always targeted?", "english"),
        ("Bhai yeh video accha hai", "hinglish"),
        ("मुस्लिमों को निशाना बनाया जा रहा है", "hinglish"),
    ],
)
def test_detect_language(text, expected):
    assert detect_language(text) == expected


def test_rule_predict_english_identity():
    result = rule_predict("Muslims and women are attacked in this video")
    assert result["religion"]["label"] == "muslim"
    assert result["gender"]["label"] == "female"


def test_rule_predict_hinglish_identity():
    result = rule_predict("viklang logon ke liye ramp chahiye")
    assert result["disability"]["label"] == "disability"


def test_predict_identity_uses_keywords_for_rule_based():
    rows, model = predict_identity(
        ["why are black people targeted", "मुस्लिमों पर हमला"],
        model="rule_based",
    )
    assert model == "rule_based"
    assert rows[0]["race"]["label"] == "black"
    assert rows[1]["religion"]["label"] == "muslim"


def test_summarize_identity_counts_and_sentiment_by_group():
    rows = [
        {
            dimension: {"label": "none", "confidence": 0.0}
            for dimension in ("race", "religion", "gender", "disability")
        },
        {
            **{
                dimension: {"label": "none", "confidence": 0.0}
                for dimension in ("religion", "gender", "disability")
            },
            "race": {"label": "black", "confidence": 0.8},
        },
        {
            **{
                dimension: {"label": "none", "confidence": 0.0}
                for dimension in ("religion", "gender", "disability")
            },
            "race": {"label": "black", "confidence": 0.7},
        },
    ]
    summary = summarize_identity(rows, ["positive", "negative", "neutral"])
    assert summary["race"]["counts"]["black"] == 2
    assert summary["race"]["counts"]["none"] == 1
    assert summary["race"]["sentiment_by_group"]["black"] == {
        "positive": 0,
        "neutral": 1,
        "negative": 1,
    }
    assert any(
        target["dimension"] == "race" and target["label"] == "black"
        for target in summary["targets"]
    )


def test_calibration_suppresses_low_confidence_and_noisy_other(monkeypatch):
    from models.identity_model import _calibrate

    monkeypatch.setenv("IDENTITY_MIN_CONFIDENCE", "0.8")
    monkeypatch.setenv("IDENTITY_OTHER_MIN_CONFIDENCE", "0.75")
    row = {
        "race": {"label": "black", "confidence": 0.2, "method": "tfidf"},
        "religion": {"label": "other", "confidence": 0.7, "method": "tfidf"},
        "gender": {"label": "female", "confidence": 0.9, "method": "tfidf"},
        "disability": {"label": "none", "confidence": 0.0, "method": "tfidf"},
    }
    _calibrate(row)
    assert row["race"]["label"] == "none"
    assert row["religion"]["label"] == "none"
    assert row["gender"]["label"] == "female"


def test_keyword_assist_fills_none_predictions(monkeypatch):
    import models.identity_model as identity

    def all_none(texts):
        return [
            {
                dimension: {"label": "none", "confidence": 0.99, "method": "tfidf"}
                for dimension in identity.DIMENSIONS
            }
            for _ in texts
        ]

    monkeypatch.setenv("IDENTITY_KEYWORD_ASSIST", "true")
    monkeypatch.setattr(identity, "_predict_tfidf", all_none)
    rows, used = identity.predict_identity(["why are black people targeted"], "tfidf")
    assert used == "tfidf"
    assert rows[0]["race"]["label"] == "black"
    assert rows[0]["race"]["method"] == "keyword"


def test_keyword_assist_can_be_disabled(monkeypatch):
    import models.identity_model as identity

    def all_none(texts):
        return [
            {
                dimension: {"label": "none", "confidence": 0.99, "method": "tfidf"}
                for dimension in identity.DIMENSIONS
            }
            for _ in texts
        ]

    monkeypatch.setenv("IDENTITY_KEYWORD_ASSIST", "false")
    monkeypatch.setattr(identity, "_predict_tfidf", all_none)
    rows, _ = identity.predict_identity(["why are black people targeted"], "tfidf")
    assert rows[0]["race"]["label"] == "none"


@pytest.mark.parametrize(
    "text,dimension,expected",
    [
        ("black screen bug", "race", "none"),
        ("white noise in audio", "race", "none"),
        ("black friday sale", "race", "none"),
        ("white background looks bad", "gender", "none"),
        ("black lives matter", "race", "black"),
        ("white people cant dance", "race", "white"),
        ("women are bad drivers", "gender", "female"),
        ("men are trash", "gender", "male"),
        ("this video is great", "gender", "none"),
    ],
)
def test_context_guard_keeps_group_mentions_and_drops_color_uses(
    text, dimension, expected
):
    rows, _ = predict_identity([text], model="rule_based")
    assert rows[0][dimension]["label"] == expected


def test_calibration_drops_noisy_other_labels(monkeypatch):
    from models.identity_model import _calibrate

    monkeypatch.setenv("IDENTITY_OTHER_MIN_CONFIDENCE", "0.95")
    row = {
        "race": {"label": "none", "confidence": 0.0, "method": "tfidf"},
        "religion": {"label": "other", "confidence": 0.91, "method": "tfidf"},
        "gender": {"label": "none", "confidence": 0.0, "method": "tfidf"},
        "disability": {"label": "none", "confidence": 0.0, "method": "tfidf"},
    }
    _calibrate(row)
    assert row["religion"]["label"] == "none"
