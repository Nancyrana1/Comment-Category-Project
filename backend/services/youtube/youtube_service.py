# backend/services/youtube/youtube_service.py

from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from services.youtube.config import YOUTUBE_API_KEY
import re

youtube = build(
    "youtube",
    "v3",
    developerKey=YOUTUBE_API_KEY
)


def get_video_id(url: str) -> str:
    """Extract video ID from any YouTube URL format."""
    patterns = [
        r"(?:v=)([a-zA-Z0-9_-]{11})",
        r"(?:youtu\.be/)([a-zA-Z0-9_-]{11})",
        r"(?:shorts/)([a-zA-Z0-9_-]{11})",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError(
        "Invalid YouTube URL. Use a full link like "
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ or "
        "https://youtu.be/dQw4w9WgXcQ."
    )


def get_video_details(video_url: str) -> dict:
    """Fetch lightweight video metadata for titles/history.

    Metadata failures are non-fatal: analysis should still run when the
    videos endpoint is unavailable or quota is exhausted.
    """
    try:
        video_id = get_video_id(video_url)
        response = youtube.videos().list(
            part="snippet,statistics",
            id=video_id,
        ).execute()
        items = response.get("items", [])
        if not items:
            return {}
        snippet = items[0]["snippet"]
        statistics = items[0].get("statistics", {})
        thumbnails = snippet.get("thumbnails", {})
        thumbnail = ""
        for size in ("maxres", "standard", "high", "medium", "default"):
            candidate = thumbnails.get(size, {}).get("url", "")
            if candidate:
                thumbnail = candidate
                break
        raw_comment_count = statistics.get("commentCount")
        try:
            comment_count = int(raw_comment_count) if raw_comment_count is not None else None
        except (TypeError, ValueError):
            comment_count = None
        return {
            "video_id": video_id,
            "title": snippet.get("title", ""),
            "channel_title": snippet.get("channelTitle", ""),
            "published_at": snippet.get("publishedAt", ""),
            "thumbnail": thumbnail,
            "comment_count": comment_count,
        }
    except (HttpError, ValueError, KeyError):
        return {}


def get_video_comments(video_url: str, max_results: int = 200):
    """
    Fetch comments from a YouTube video URL.
    Returns list of dicts with 'text' and 'likes'.
    """
    try:
        video_id = get_video_id(video_url)
    except ValueError as e:
        raise ValueError(str(e))

    comments     = []
    next_page    = None

    while len(comments) < max_results:
        try:
            response = youtube.commentThreads().list(
                part="snippet",
                videoId=video_id,
                maxResults=min(100, max_results - len(comments)),
                textFormat="plainText",
                order="relevance",
                pageToken=next_page
            ).execute()

        except HttpError as e:
            # comments disabled, private video, etc.
            raise RuntimeError(f"YouTube API error: {e.reason}")

        for item in response.get("items", []):
            snippet = item["snippet"]["topLevelComment"]["snippet"]
            comments.append({
                "text":         snippet["textDisplay"],      # ← renamed from "comment"
                "likes":        snippet.get("likeCount", 0),
                "author":       snippet["authorDisplayName"],
                "published_at": snippet["publishedAt"],
                "reply_count":  item["snippet"].get("totalReplyCount", 0),
            })

        next_page = response.get("nextPageToken")
        if not next_page:
            break   # no more pages

    return comments