import argparse
import sys
from pathlib import Path

import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from services.youtube.youtube_service import get_video_comments, get_video_id

DEFAULT_OUTPUT = BACKEND_DIR / "data" / "raw_comments.csv"


def collect_comments(urls, max_comments, output_path):
    collected = []
    for url in urls:
        try:
            video_id = get_video_id(url)
            comments = get_video_comments(url, max_results=max_comments)
        except (ValueError, RuntimeError) as error:
            print(f"Skipping {url}: {error}")
            continue

        for comment in comments:
            collected.append({"video_id": video_id, **comment, "label": ""})
        print(f"Fetched {len(comments)} comments from {video_id}")

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.exists() and output_path.stat().st_size:
        existing = pd.read_csv(output_path)
    else:
        existing = pd.DataFrame()

    new_data = pd.DataFrame(collected)
    combined = pd.concat([existing, new_data], ignore_index=True)
    if not combined.empty:
        combined.drop_duplicates(subset=["video_id", "text"], inplace=True)
    combined.to_csv(output_path, index=False, encoding="utf-8-sig")
    print(f"Saved {len(combined)} unique comments to {output_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Collect public YouTube comments for sentiment labeling."
    )
    parser.add_argument(
        "--url", action="append", required=True,
        help="YouTube video URL; repeat for multiple videos.",
    )
    parser.add_argument(
        "--max-comments", type=int, default=500,
        help="Maximum comments per video (default: 500).",
    )
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    arguments = parser.parse_args()
    if arguments.max_comments < 1:
        parser.error("--max-comments must be greater than zero")
    collect_comments(arguments.url, arguments.max_comments, arguments.output)