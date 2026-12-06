import pytest

from services.youtube.youtube_service import get_video_id


@pytest.mark.parametrize(
    "url,expected",
    [
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"),
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s", "dQw4w9WgXcQ"),
    ],
)
def test_get_video_id(url, expected):
    assert get_video_id(url) == expected


def test_get_video_id_rejects_invalid_url():
    with pytest.raises(ValueError):
        get_video_id("https://example.com/not-youtube")
