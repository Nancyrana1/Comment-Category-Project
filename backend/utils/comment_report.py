import csv
import re
from collections import Counter, defaultdict
from pathlib import Path


POSITIVE_WORDS = {
    "good", "great", "nice", "amazing", "awesome", "beautiful", "best",
    "excellent", "love", "loved", "lovely", "thanks", "thank", "respect",
    "helpful", "interesting", "wonderful", "brilliant", "agree", "true",
    "accha", "achha", "badhiya", "mast", "zabardast", "shandar", "wah",
    "waah", "sahi", "dhanyawad", "dhanyavaad", "blessed", "blessings",
    "अच्छा", "अच्छी", "अच्छे", "सुंदर", "शानदार", "बेहतरीन", "धन्यवाद",
    "प्रेम", "सत्य", "जय", "आशीर्वाद", "सही", "प्यारा", "प्यारी",
}
NEGATIVE_WORDS = {
    "bad", "hate", "hated", "awful", "terrible", "worst", "wrong",
    "shame", "stupid", "idiot", "fake", "lies", "liar", "disgusting",
    "disappointed", "ridiculous", "boring", "useless", "waste", "racist",
    "racism", "pathetic", "nonsense", "bakwas", "bekar", "faltu", "bura",
    "ghatiya", "jhooth", "jhoota", "nafrat",
    "बुरा", "बुरी", "बुरे", "बेकार", "घटिया", "नफरत", "गलत", "झूठ",
    "बकवास", "गंदा", "निराश",
}
NEGATORS = {"not", "never", "no", "dont", "doesnt", "didnt", "isnt", "wasnt", "nahi", "nahin", "nhi", "नहीं", "नही", "मत"}
POSITIVE_EMOJIS = {"❤️", "❤", "😍", "🥰", "👏", "🙌", "👍", "💯", "😊", "🙏", "🔥"}
NEGATIVE_EMOJIS = {"😡", "🤬", "👎", "😠", "😞", "😢", "💔", "🤮"}

TOPIC_TERMS = {
    "race": {"race", "racial", "racism", "racist", "black", "white", "african american", "black people", "white people"},
    "religion": {"religion", "religious", "hindu", "hinduism", "muslim", "islam", "christian", "christianity", "sikh", "sikhism", "buddhist", "buddhism", "jew", "jewish", "atheist", "god", "krishna", "jesus", "allah", "quran", "bible", "temple", "mosque", "church", "mandir", "masjid", "bhagwan", "धर्म", "धार्मिक", "हिंदू", "हिन्दू", "मुस्लिम", "इस्लाम", "ईसाई", "सिख", "बौद्ध", "ईश्वर", "भगवान", "कृष्ण", "अल्लाह", "मंदिर", "मस्जिद"},
    "ethnicity": {"ethnicity", "ethnic", "latino", "hispanic", "arab", "african", "asian", "indian", "south asian", "जातीय", "नस्ल"},
    "caste": {"caste", "dalit", "brahmin", "shudra", "जाति", "दलित", "ब्राह्मण"},
    "nationality": {"nationality", "american", "america", "indian", "india", "immigrant", "immigrants", "भारतीय", "अमेरिकी", "भारत", "अमेरिका", "प्रवासी"},
    "gender_or_sexuality": {"gender", "woman", "women", "man", "men", "female", "male", "transgender", "lesbian", "gay"},
    "disability": {"disability", "disabled", "autistic", "blind", "deaf"},
    "politics_or_policy": {"policy", "bail", "crime", "police", "court", "law", "government", "president", "election", "republican", "democrat", "congress"},
    "video_or_creator": {"video", "channel", "creator", "host", "speaker", "narration", "editing", "content"},
}

VIDEO_LABELS = {
    "Scx7izaqzo4": "Indian religious video",
    "HlKu6Whdilo": "Racism in America",
    "QsHQxRlBy6Y": "General knowledge",
}


def _contains_term(text, term):
    pattern = rf"(?<!\w){re.escape(term)}(?!\w)"
    return re.search(pattern, text) is not None


def classify_comment(text):
    normalized = str(text or "").lower()
    tokens = re.findall(r"[a-z]+|[\u0900-\u097f]+", normalized)
    positive_score = 0
    negative_score = 0

    for index, token in enumerate(tokens):
        negated = any(previous in NEGATORS for previous in tokens[max(0, index - 3):index])
        if token in POSITIVE_WORDS:
            if negated:
                negative_score += 1
            else:
                positive_score += 1
        if token in NEGATIVE_WORDS:
            if negated:
                positive_score += 1
            else:
                negative_score += 1

    positive_score += sum(1 for emoji in POSITIVE_EMOJIS if emoji in normalized)
    negative_score += sum(1 for emoji in NEGATIVE_EMOJIS if emoji in normalized)

    if positive_score > negative_score:
        sentiment = "positive"
    elif negative_score > positive_score:
        sentiment = "negative"
    else:
        sentiment = "neutral"

    topics = []
    if sentiment == "negative":
        topics = [
            category
            for category, terms in TOPIC_TERMS.items()
            if any(_contains_term(normalized, term) for term in terms)
        ]
        if not topics:
            topics = ["general_or_unclear"]

    return {"sentiment": sentiment, "negative_topics": topics}


def _summarize(comments):
    sentiment_counts = Counter()
    topic_counts = Counter()
    examples = defaultdict(list)

    for comment in comments:
        classification = classify_comment(comment.get("text", ""))
        sentiment_counts[classification["sentiment"]] += 1
        if classification["sentiment"] == "negative":
            for topic in classification["negative_topics"]:
                topic_counts[topic] += 1
                if len(examples[topic]) < 3:
                    examples[topic].append(str(comment.get("text", ""))[:400])

    total = sum(sentiment_counts.values())
    percentages = {
        sentiment: round(sentiment_counts[sentiment] / total * 100, 1) if total else 0.0
        for sentiment in ("positive", "neutral", "negative")
    }
    if total:
        most_common = max(sentiment_counts, key=sentiment_counts.get)
        percentages[most_common] = round(100.0 - sum(percentages.values()) + percentages[most_common], 1)

    return {
        "total_comments": total,
        "sentiment_counts": {
            sentiment: sentiment_counts[sentiment]
            for sentiment in ("positive", "neutral", "negative")
        },
        "sentiment_percentages": percentages,
        "negative_topic_counts": dict(topic_counts.most_common()),
        "negative_topic_examples": dict(examples),
    }


def build_comment_report(csv_path):
    path = Path(csv_path)
    if not path.exists() or path.stat().st_size == 0:
        return {"analysis_method": "rule_based", "videos": [], "overall": _summarize([])}

    comments_by_video = defaultdict(list)
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            video_id = (row.get("video_id") or "").strip()
            if video_id and (row.get("text") or "").strip():
                comments_by_video[video_id].append(row)

    videos = []
    all_comments = []
    for video_id, comments in comments_by_video.items():
        all_comments.extend(comments)
        videos.append({
            "video_id": video_id,
            "label": VIDEO_LABELS.get(video_id, "YouTube video"),
            "url": f"https://www.youtube.com/watch?v={video_id}",
            **_summarize(comments),
        })

    return {
        "analysis_method": "rule_based",
        "note": "Exploratory keyword and emoji indicators; not a trained classifier. Topics are term matches in negative-scored comments, may overlap, and require human review.",
        "videos": videos,
        "overall": _summarize(all_comments),
    }
