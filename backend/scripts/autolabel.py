import pandas as pd
import re
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
RAW_FILE = BACKEND_DIR / "data" / "raw_comments.csv"
OUTPUT_FILE = BACKEND_DIR / "data" / "autolabeled_comments.csv"

POSITIVE_WORDS = [
    "accha","achha","badhiya","mast","zabardast","gazab","shandar",
    "lajawab","wah","waah","best","superb","amazing","dhansu","sahi",
    "ekdum","bindaas","solid","fire","mind blowing","love","loved"
]
NEGATIVE_WORDS = [
    "bakwas","bekar","faltu","ganda","bura","kharab","worst",
    "terrible","useless","waste","boring","pathetic","nonsense",
    "disappointed","clickbait","stop","dislike","report"
]
POSITIVE_EMOJIS = set(["🔥","💯","👏","❤️","😍","🥰","💪","🙌","✅","⭐","🌟","👑","😂","🤣"])
NEGATIVE_EMOJIS = set(["😡","🤬","💔","😤","👎","🤮","😒","❌","🗑️","🤡"])


def auto_label(text, likes):
    text_lower = text.lower()
    words      = text_lower.split()

    pos = 0
    neg = 0

    # keyword scoring
    pos += sum(2 for w in POSITIVE_WORDS if w in text_lower)
    neg += sum(2 for w in NEGATIVE_WORDS if w in text_lower)

    # emoji scoring
    pos += sum(1 for c in text if c in POSITIVE_EMOJIS)
    neg += sum(1 for c in text if c in NEGATIVE_EMOJIS)

    # likes as weak signal
    if likes > 200:
        pos += 1

    # repeated punctuation signals strong emotion
    if re.search(r"!{2,}", text):
        pos += 1  # usually excitement
    if re.search(r"\?{2,}", text):
        neg += 0.5  # usually frustration

    if pos > neg + 1:
        return "positive"
    elif neg > pos + 1:
        return "negative"
    else:
        return "neutral"


if not RAW_FILE.exists() or RAW_FILE.stat().st_size == 0:
    raise SystemExit(f"No collected comments found at {RAW_FILE}")

df = pd.read_csv(RAW_FILE)
df["text"] = df["text"].fillna("").astype(str)
if "likes" not in df.columns:
    df["likes"] = 0
df["likes"] = pd.to_numeric(df["likes"], errors="coerce").fillna(0)
df["label"] = df.apply(lambda r: auto_label(r["text"], r["likes"]), axis=1)
df["label_source"] = "weak"

print(df["label"].value_counts())
df.to_csv(OUTPUT_FILE, index=False, encoding="utf-8-sig")
print(f"Saved weak labels to {OUTPUT_FILE}; manually verify labels before training.")