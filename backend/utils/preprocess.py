import math
import re

try:
    import emoji
except ImportError:
    emoji = None


def clean_hinglish(text):
    text = str(text or "")
    if emoji is not None:
        text = emoji.demojize(text, delimiters=(" EMJ_", " "))

    text = text.lower()
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    text = re.sub(r"@\w+", " mention ", text)
    text = re.sub(r"(.)\1{2,}", r"\1\1", text)
    text = re.sub(r"[^\w\s\u0900-\u097f]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_features(text, likes=0):

    POSITIVE_EMOJIS = {
        "🔥", "💯", "👏", "❤️", "😍",
        "🥰", "💪", "✅", "😂", "🤣"
    }

    NEGATIVE_EMOJIS = {
        "😡", "🤬", "💔", "😤", "👎",
        "🤮", "😒", "❌"
    }

    POSITIVE_WORDS = [
        "accha",
        "badhiya",
        "mast",
        "zabardast",
        "gazab",
        "best",
        "amazing",
        "wah"
    ]

    NEGATIVE_WORDS = [
        "bakwas",
        "bekar",
        "faltu",
        "worst",
        "useless",
        "waste",
        "boring"
    ]

    text_lower = text.lower()

    # Tokenize once
    words = re.findall(
        r"\b[\w\u0900-\u097F]+\b",
        text_lower
    )

    word_set = set(words)

    return {
        "likes": math.log1p(max(0, float(likes or 0))),

        "positive_emoji_count":
            sum(1 for c in text if c in POSITIVE_EMOJIS),

        "negative_emoji_count":
            sum(1 for c in text if c in NEGATIVE_EMOJIS),

        "positive_word_count":
            sum(1 for w in words if w in POSITIVE_WORDS),

        "negative_word_count":
            sum(1 for w in words if w in NEGATIVE_WORDS),

        "has_devanagari":
            int(bool(re.search(
                r"[\u0900-\u097F]",
                text
            ))),

        "exclamation_count":
            text.count("!"),

        "is_all_caps":
            int(text.isupper() and len(text) > 3),

        "word_count":
            len(words),

        "repeated_chars":
            int(bool(
                re.search(r"(.)\1{2,}", text)
            )),
    }