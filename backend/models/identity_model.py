"""Identity / target-group classification for CommentIQ.

Four independent dimensions are predicted for every comment:

* race       -> none, white, black, asian, latino, other
* religion   -> none, christian, muslim, jewish, hindu, buddhist, atheist, other
* gender     -> none, male, female, transgender, other
* disability -> none, disability

The trained models use the English ``comment_train.csv`` annotations.  Hinglish
comments (Roman Hindi or Devanagari) fall back to a bilingual keyword lexicon
because there is currently no Hinglish identity-labelled dataset.
"""

from __future__ import annotations

import json
import os
import pickle
import re
from pathlib import Path

import numpy as np
import pandas as pd

from utils.preprocess import clean_hinglish


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data" / "identity"
TRAINED_DIR = BASE_DIR / "trained"

TFIDF_VECTORIZER_PATH = TRAINED_DIR / "identity_tfidf_vectorizer.pkl"
TFIDF_MODELS_PATH = TRAINED_DIR / "identity_tfidf_models.pkl"
LSTM_MODEL_PATH = TRAINED_DIR / "identity_lstm_model.keras"
LSTM_VOCABULARY_PATH = TRAINED_DIR / "identity_lstm_vocabulary.json"
BERT_DIR = TRAINED_DIR / "identity_bert"

DIMENSIONS = ("race", "religion", "gender", "disability")

IDENTITY_LABELS: dict[str, tuple[str, ...]] = {
    "race": ("none", "white", "black", "asian", "latino", "other"),
    "religion": (
        "none",
        "christian",
        "muslim",
        "jewish",
        "hindu",
        "buddhist",
        "atheist",
        "other",
    ),
    "gender": ("none", "male", "female", "transgender", "other"),
    "disability": ("none", "disability"),
}

DISPLAY_LABELS = {
    "race": {
        "none": "No race reference",
        "white": "White",
        "black": "Black",
        "asian": "Asian",
        "latino": "Latino / Hispanic",
        "other": "Other race",
    },
    "religion": {
        "none": "No religion reference",
        "christian": "Christian",
        "muslim": "Muslim",
        "jewish": "Jewish",
        "hindu": "Hindu",
        "buddhist": "Buddhist",
        "atheist": "Atheist",
        "other": "Other religion",
    },
    "gender": {
        "none": "No gender reference",
        "male": "Male",
        "female": "Female",
        "transgender": "Transgender / LGBTQ+",
        "other": "Other gender",
    },
    "disability": {
        "none": "No disability reference",
        "disability": "Disability",
    },
}

# Keywords used for the rule-based path and for Hinglish fallback.  English and
# Roman-Hinglish terms are word-boundary matched; Devanagari terms are matched
# as substrings.
IDENTITY_TERMS: dict[str, dict[str, set[str]]] = {
    "race": {
        "white": {
            "white", "whites", "white people", "caucasian", "gora", "gore", "gori",
        },
        "black": {
            "black", "blacks", "black people", "african american",
            "african-american", "negro", "kala", "kale", "kaali", "काला", "काले",
        },
        "asian": {
            "asian", "asians", "chinese", "japanese", "korean", "desi", "brown people",
            "एशियाई", "चीनी", "जापानी", "कोरियाई",
        },
        "latino": {
            "latino", "latina", "latinx", "hispanic", "mexican",
            "लातीनी", "हिस्पैनिक", "मैक्सिकन",
        },
        "other": {
            "arab", "middle eastern", "native american", "indigenous", "romani",
            "अरब", "मूल निवासी",
        },
    },
    "religion": {
        "christian": {
            "christian", "christians", "christianity", "jesus", "church", "bible",
            "catholic", "pope", "ईसाई", "ईसाईयत", "यीशु", "चर्च", "बाइबल",
            "कैथोलिक",
        },
        "muslim": {
            "muslim", "muslims", "islam", "islamic", "islamist", "allah", "quran",
            "koran", "mosque", "mullah", "maulvi", "namaz", "मुस्लिम", "इस्लाम",
            "इस्लामी", "अल्लाह", "कुरान", "मस्जिद", "मौलवी", "नमाज",
        },
        "jewish": {
            "jewish", "jew", "jews", "judaism", "torah", "synagogue", "zionist",
            "zionism", "यहूदी", "यहूदी धर्म", "सिनेगॉग", "ज़ायोनिस्ट",
        },
        "hindu": {
            "hindu", "hindus", "hinduism", "bhagwan", "krishna", "shiva", "mandir",
            "veda", "gita", "हिंदू", "हिन्दू", "हिंदू धर्म", "भगवान", "कृष्ण",
            "शिव", "मंदिर", "वेद", "गीता",
        },
        "buddhist": {
            "buddhist", "buddhism", "buddha", "dalai lama", "बौद्ध", "बुद्ध",
            "दलाई लामा",
        },
        "atheist": {
            "atheist", "atheists", "atheism", "nastik", "nastikta", "नास्तिक",
            "नास्तिकता",
        },
        "other": {
            "sikh", "sikhism", "gurudwara", "jain", "jainism", "parsi",
            "zoroastrian", "religion", "religious", "dharm", "dharma", "dharmik",
            "सिख", "सिख धर्म", "गुरुद्वारा", "जैन", "पारसी", "धर्म", "धार्मिक",
        },
    },
    "gender": {
        "male": {
            "male", "males", "man", "men", "boy", "boys", "ladka", "ladke", "aadmi",
            "purush", "मर्द", "आदमी", "पुरुष", "लड़का", "लड़के",
        },
        "female": {
            "female", "females", "woman", "women", "girl", "girls", "ladki",
            "ladkiyan", "aurat", "mahila", "स्त्री", "महिला", "औरत", "लड़की",
            "लड़कियां",
        },
        "transgender": {
            "transgender", "trans", "transwoman", "transman", "nonbinary",
            "non-binary", "lgbt", "lgbtq", "queer", "gay", "lesbian", "hijra",
            "kinnar", "तृतीय पंथी", "हिजड़ा", "किन्नर", "समलैंगिक", "गे", "लेस्बियन",
        },
        "other": {
            "gender", "sexism", "sexist", "feminism", "feminist", "patriarchy",
            "लिंग", "लैंगिक", "लिंगभेद", "नारीवाद", "पितृसत्ता",
        },
    },
    "disability": {
        "disability": {
            "disability", "disabled", "disabilities", "handicap", "handicapped",
            "autistic", "autism", "blind", "deaf", "wheelchair",
            "differently abled", "divyang", "viklang", "अपंग", "विकलांग",
            "दिव्यांग", "अंधा", "अंधे", "बहरा", "बहरे", "ऑटिस्टिक", "व्हीलचेयर",
        },
    },
}

HINGLISH_MARKERS = {
    "hai", "hain", "nahi", "nahin", "nhi", "kya", "kyu", "kyun", "bhai", "behen",
    "accha", "achha", "bahut", "bohot", "desh", "bharat", "hindustan",
    "hoga", "hogi", "karo", "karna", "raha", "rahi", "gaya", "gayi",
    "bhi", "toh", "mein", "tum", "aap", "yeh", "woh", "kaise", "kaisa", "kaisi",
    "sahi", "galat", "bakwas", "yaar", "dost", "bhagwan", "dharm", "jaati",
    "jati", "nasl", "ling", "aurat", "aadmi", "ladka", "ladki", "logon",
    "liye", "chahiye", "karte", "karta", "hota", "hoti", "wala", "wali",
    "mera", "tera", "apna", "sab", "thoda", "haan", "ji", "ek", "ki", "ke",
}

# Words that are strongly Hinglish on their own.  A single match is enough.
STRONG_HINGLISH_MARKERS = {
    "bhai", "behen", "yaar", "nahi", "nahin", "nhi", "kya", "hai", "hain",
    "accha", "achha", "bahut", "bohot", "kyun", "kyu", "toh", "viklang",
    "divyang", "jaati", "nasl", "dharm", "ling", "bakwas",
}

_DEVANAGARI_RE = re.compile(r"[\u0900-\u097f]")
_WORD_RE = re.compile(r"[a-z]+")
_SPACE_RE = re.compile(r"\s+")


def detect_language(text: str) -> str:
    """Return ``hinglish`` or ``english`` using a conservative heuristic."""

    value = str(text or "")
    if _DEVANAGARI_RE.search(value):
        return "hinglish"
    tokens = set(_WORD_RE.findall(value.lower()))
    if tokens & STRONG_HINGLISH_MARKERS:
        return "hinglish"
    if len(tokens & HINGLISH_MARKERS) >= 2:
        return "hinglish"
    return "english"


def _contains_term(text: str, term: str) -> bool:
    if not term:
        return False
    if _DEVANAGARI_RE.search(term):
        return term in text
    pattern = rf"(?<!\w){re.escape(term)}(?!\w)"
    return re.search(pattern, text) is not None


def rule_predict(text: str) -> dict[str, dict]:
    """Keyword identity prediction used for rule-based mode and Hinglish."""

    normalized = _SPACE_RE.sub(" ", str(text or "").lower()).strip()
    result: dict[str, dict] = {}
    for dimension, categories in IDENTITY_TERMS.items():
        best_label = "none"
        best_count = 0
        for label, terms in categories.items():
            count = sum(1 for term in terms if _contains_term(normalized, term))
            if count > best_count:
                best_label = label
                best_count = count
        confidence = 0.0 if best_count == 0 else min(0.9, 0.45 + 0.15 * best_count)
        result[dimension] = {
            "label": best_label,
            "confidence": round(confidence, 3),
            "method": "keyword",
        }
    return result


def _empty_prediction() -> dict[str, dict]:
    return {
        dimension: {"label": "none", "confidence": 0.0, "method": "unavailable"}
        for dimension in DIMENSIONS
    }


# Lexical models learn that "black"/"white" indicate race and that gendered
# words indicate gender.  In production comments those tokens are often about
# colors or unrelated phrases ("black screen", "white noise", "white background
# looks bad").  These lists keep obvious non-group uses from becoming labels.
_RACE_GROUP_TERMS = {
    "people", "person", "man", "men", "woman", "women", "boy", "girl", "guy",
    "kid", "child", "teen", "teenager", "community", "race", "racial",
    "racist", "racism", "ethnic", "ethnicity", "african", "african-american",
    "indian", "asian", "latino", "hispanic", "minority", "culture", "cultural",
    "life", "lives", "neighborhood", "police", "slavery", "slave",
    "discrimination", "segregation", "apartheid", "friend", "family", "folk",
    "human", "skin", "privilege", "supremacy", "supremacist", "history",
    "america", "american", "africa", "diversity", "immigrant", "ancestor",
    "ancestry",
}
_RACE_COLOR_TERMS = {
    "screen", "background", "noise", "friday", "dress", "shirt", "tshirt",
    "tee", "hair", "paint", "car", "wall", "text", "theme", "mode", "belt",
    "coffee", "chocolate", "board", "whiteboard", "blackboard", "color",
    "colour", "pixel", "frame", "light", "shadow", "cloud", "smoke", "wine",
    "rice", "box", "hole", "market", "metal", "mirror", "house", "paper",
    "suit", "tie", "shoe", "cat", "dog", "horse", "bird", "bear", "pepper",
    "tea", "milk", "bread", "snow", "sand", "beach", "tooth", "magic", "ops",
}
_GENDER_TERMS = {
    "male", "female", "man", "men", "woman", "women", "boy", "girl", "guy",
    "lady", "gentleman", "gender", "transgender", "trans", "transsexual",
    "nonbinary", "non-binary", "lgbt", "lgbtq", "gay", "lesbian", "bisexual",
    "queer", "she", "her", "he", "him", "his", "wife", "husband", "mom",
    "mother", "dad", "father", "sister", "brother", "daughter", "son", "aunt",
    "uncle", "girlfriend", "boyfriend", "actress", "actor", "queen", "king",
    "princess", "prince", "mrs", "mr", "ms", "madam", "sir", "bro", "dude",
    "sis", "grandma", "grandpa", "grandmother", "grandfather", "widow",
    "widower", "bride", "groom", "pregnant", "pregnancy", "menstrual",
    "breastfeeding",
}


def _normalized_tokens(text: str) -> set[str]:
    tokens = set()
    for token in re.findall(r"[a-z]+(?:[-'][a-z]+)*", str(text or "").lower()):
        if token.endswith("'s"):
            token = token[:-2]
        elif len(token) > 3 and token.endswith("s"):
            token = token[:-1]
        tokens.add(token)
    return tokens


def _apply_context_guard(text: str, row: dict[str, dict]) -> None:
    """Drop color and gender labels that have no group context in the text."""

    tokens = _normalized_tokens(text)

    race = row.get("race") or {}
    if race.get("label") in {"black", "white"}:
        if tokens & _RACE_COLOR_TERMS and not tokens & _RACE_GROUP_TERMS:
            row["race"] = {
                "label": "none",
                "confidence": 0.0,
                "method": race.get("method", "rule"),
            }

    gender = row.get("gender") or {}
    if gender.get("label") in {"male", "female", "transgender"}:
        if not tokens & _GENDER_TERMS:
            row["gender"] = {
                "label": "none",
                "confidence": 0.0,
                "method": gender.get("method", "rule"),
            }


def _calibrate(row: dict[str, dict]) -> None:
    """Suppress low-confidence labels and the noisy ``other`` catch-all."""

    model_min = float(os.getenv("IDENTITY_MIN_CONFIDENCE", "0.8"))
    keyword_min = float(os.getenv("IDENTITY_KEYWORD_MIN_CONFIDENCE", "0.4"))
    other_min = float(os.getenv("IDENTITY_OTHER_MIN_CONFIDENCE", "0.95"))
    keyword_other_min = float(
        os.getenv("IDENTITY_KEYWORD_OTHER_MIN_CONFIDENCE", "0.6")
    )

    for value in row.values():
        label = value.get("label", "none")
        if label == "none":
            continue
        confidence = float(value.get("confidence") or 0.0)
        is_keyword = value.get("method") == "keyword"
        threshold = keyword_min if is_keyword else model_min
        if label == "other":
            threshold = max(threshold, keyword_other_min if is_keyword else other_min)
        if confidence < threshold:
            value["label"] = "none"
            value["confidence"] = 0.0


# ---------------------------------------------------------------------------
# Dataset helpers
# ---------------------------------------------------------------------------


def load_identity_split(split: str = "train") -> pd.DataFrame:
    path = DATA_DIR / f"{split}.csv"
    if not path.exists() or path.stat().st_size == 0:
        raise FileNotFoundError(
            f"Identity split is missing: {path}. Run scripts/prepare_identity_data.py first."
        )
    data = pd.read_csv(path)
    data["text"] = data["text"].fillna("").astype(str)
    for dimension, labels in IDENTITY_LABELS.items():
        unknown = set(data[dimension].dropna().unique()) - set(labels)
        if unknown:
            raise ValueError(f"Unexpected {dimension} labels: {sorted(unknown)}")
        data[dimension] = data[dimension].fillna("none").astype(str)
    return data


def _encode_labels(data: pd.DataFrame) -> dict[str, np.ndarray]:
    encoded = {}
    for dimension, labels in IDENTITY_LABELS.items():
        lookup = {label: index for index, label in enumerate(labels)}
        encoded[dimension] = np.asarray(
            [lookup.get(value, 0) for value in data[dimension]],
            dtype=np.int32,
        )
    return encoded


def _classification_report(dimension, expected, predicted) -> None:
    from sklearn.metrics import classification_report

    print(f"\n[{dimension}]")
    print(
        classification_report(
            expected,
            predicted,
            labels=list(IDENTITY_LABELS[dimension]),
            zero_division=0,
        )
    )


# ---------------------------------------------------------------------------
# TF-IDF + Logistic Regression
# ---------------------------------------------------------------------------

_tfidf_vectorizer = None
_tfidf_models = None


def train_tfidf(
    data_dir: Path = DATA_DIR,
    trained_dir: Path = TRAINED_DIR,
    max_features: int = 40000,
) -> None:
    global _tfidf_vectorizer, _tfidf_models

    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression

    train = load_identity_split("train")
    test = load_identity_split("test")

    vectorizer = TfidfVectorizer(
        max_features=max_features,
        ngram_range=(1, 2),
        min_df=3,
        sublinear_tf=True,
    )
    train_features = vectorizer.fit_transform(train["text"].map(clean_hinglish))
    test_features = vectorizer.transform(test["text"].map(clean_hinglish))

    models = {}
    for dimension, labels in IDENTITY_LABELS.items():
        classifier = LogisticRegression(
            max_iter=1000,
            C=2.0,
            class_weight="balanced",
        )
        classifier.fit(train_features, train[dimension])
        predictions = classifier.predict(test_features)
        _classification_report(dimension, test[dimension], predictions)
        models[dimension] = classifier

    trained_dir.mkdir(parents=True, exist_ok=True)
    with (trained_dir / TFIDF_VECTORIZER_PATH.name).open("wb") as file:
        pickle.dump(vectorizer, file)
    with (trained_dir / TFIDF_MODELS_PATH.name).open("wb") as file:
        pickle.dump(models, file)

    _tfidf_vectorizer = vectorizer
    _tfidf_models = models
    print(f"\nIdentity TF-IDF artifacts saved to {trained_dir}")


def load_tfidf():
    global _tfidf_vectorizer, _tfidf_models

    if _tfidf_vectorizer is None or _tfidf_models is None:
        if (
            not TFIDF_VECTORIZER_PATH.exists()
            or TFIDF_VECTORIZER_PATH.stat().st_size == 0
            or not TFIDF_MODELS_PATH.exists()
            or TFIDF_MODELS_PATH.stat().st_size == 0
        ):
            raise FileNotFoundError(
                "Identity TF-IDF artifacts are missing. Train them first."
            )
        with TFIDF_VECTORIZER_PATH.open("rb") as file:
            _tfidf_vectorizer = pickle.load(file)
        with TFIDF_MODELS_PATH.open("rb") as file:
            _tfidf_models = pickle.load(file)
    return _tfidf_vectorizer, _tfidf_models


def _predict_tfidf(texts: list[str]) -> list[dict]:
    vectorizer, models = load_tfidf()
    features = vectorizer.transform([clean_hinglish(text) for text in texts])
    rows = []
    for index in range(len(texts)):
        row = {}
        for dimension, classifier in models.items():
            probabilities = classifier.predict_proba(features[index])
            classes = list(classifier.classes_)
            best = int(np.argmax(probabilities))
            row[dimension] = {
                "label": str(classes[best]),
                "confidence": round(float(probabilities[0][best]), 3),
                "method": "tfidf",
            }
        rows.append(row)
    return rows


# ---------------------------------------------------------------------------
# LSTM (shared encoder, four softmax heads)
# ---------------------------------------------------------------------------

IDENTITY_SEQUENCE_LENGTH = 120
IDENTITY_MAX_VOCABULARY = 40000
_identity_lstm_model = None
_identity_lstm_vocabulary = None


def _tensorflow():
    try:
        import tensorflow as tf
    except ImportError as error:  # pragma: no cover - dependency error path
        raise RuntimeError(
            "TensorFlow is required for the identity LSTM. Install backend requirements."
        ) from error
    return tf


def _vectorize_identity(texts: list[str], vocabulary: list[str]) -> np.ndarray:
    token_ids = {token: index for index, token in enumerate(vocabulary)}
    sequences = []
    for text in texts:
        tokens = clean_hinglish(str(text or "")).split()[:IDENTITY_SEQUENCE_LENGTH]
        sequence = [token_ids.get(token, 1) for token in tokens]
        sequence.extend([0] * (IDENTITY_SEQUENCE_LENGTH - len(sequence)))
        sequences.append(sequence)
    return np.asarray(sequences, dtype=np.int32)


def _class_weights(labels: np.ndarray, class_count: int) -> np.ndarray:
    counts = np.bincount(labels, minlength=class_count).astype(np.float64)
    counts[counts == 0] = 1.0
    weights = len(labels) / (class_count * counts)
    return weights[labels]


def _class_weight_vector(labels: np.ndarray, class_count: int) -> np.ndarray:
    counts = np.bincount(labels, minlength=class_count).astype(np.float64)
    counts[counts == 0] = 1.0
    return len(labels) / (class_count * counts)


def train_lstm(
    trained_dir: Path = TRAINED_DIR,
    epochs: int | None = None,
    sample: int | None = None,
) -> None:
    global _identity_lstm_model, _identity_lstm_vocabulary

    tf = _tensorflow()
    tf.keras.utils.set_random_seed(42)

    train = load_identity_split("train")
    validation = load_identity_split("validation")
    sample = sample or int(os.getenv("IDENTITY_LSTM_SAMPLE", "0"))
    if sample and sample < len(train):
        parts = []
        for _, frame in train.groupby("race", group_keys=False):
            count = max(1, int(round(sample * len(frame) / len(train))))
            parts.append(frame.sample(n=min(len(frame), count), random_state=42))
        train = pd.concat(parts).sample(frac=1, random_state=42).reset_index(drop=True)
        print(f"Using an LSTM training sample of {len(train):,} rows.")

    train_texts = train["text"].map(clean_hinglish).tolist()
    validation_texts = validation["text"].map(clean_hinglish).tolist()
    train_labels = _encode_labels(train)
    validation_labels = _encode_labels(validation)

    vectorizer = tf.keras.layers.TextVectorization(
        max_tokens=IDENTITY_MAX_VOCABULARY,
        output_mode="int",
        output_sequence_length=IDENTITY_SEQUENCE_LENGTH,
        standardize=None,
        split="whitespace",
    )
    vectorizer.adapt(train_texts)
    vocabulary = vectorizer.get_vocabulary()
    train_sequences = vectorizer(tf.constant(train_texts)).numpy()
    validation_sequences = vectorizer(tf.constant(validation_texts)).numpy()

    inputs = tf.keras.Input(
        shape=(IDENTITY_SEQUENCE_LENGTH,),
        dtype=tf.int32,
        name="comment_tokens",
    )
    embeddings = tf.keras.layers.Embedding(
        input_dim=len(vocabulary),
        output_dim=64,
        mask_zero=True,
    )(inputs)
    sequence = tf.keras.layers.Bidirectional(tf.keras.layers.LSTM(48))(embeddings)
    sequence = tf.keras.layers.Dropout(0.3)(sequence)
    shared = tf.keras.layers.Dense(64, activation="relu")(sequence)
    outputs = {
        dimension: tf.keras.layers.Dense(
            len(IDENTITY_LABELS[dimension]),
            activation="softmax",
            name=f"{dimension}_output",
        )(shared)
        for dimension in DIMENSIONS
    }
    model = tf.keras.Model(inputs=inputs, outputs=outputs)
    model.compile(
        optimizer="adam",
        loss={
            dimension: "sparse_categorical_crossentropy" for dimension in DIMENSIONS
        },
        metrics={dimension: ["accuracy"] for dimension in DIMENSIONS},
    )

    sample_weights = {
        dimension: _class_weights(
            train_labels[dimension], len(IDENTITY_LABELS[dimension])
        )
        for dimension in DIMENSIONS
    }
    epochs = epochs or int(os.getenv("IDENTITY_LSTM_EPOCHS", "6"))
    model.fit(
        train_sequences,
        {dimension: train_labels[dimension] for dimension in DIMENSIONS},
        validation_data=(
            validation_sequences,
            {dimension: validation_labels[dimension] for dimension in DIMENSIONS},
        ),
        epochs=epochs,
        batch_size=int(os.getenv("IDENTITY_LSTM_BATCH_SIZE", "128")),
        sample_weight=sample_weights,
        callbacks=[
            tf.keras.callbacks.EarlyStopping(
                monitor="val_loss",
                patience=2,
                restore_best_weights=True,
            )
        ],
        verbose=2,
    )

    validation_probabilities = model.predict(validation_sequences, verbose=0)
    for dimension in DIMENSIONS:
        predicted = validation_probabilities[dimension].argmax(axis=1)
        expected = [IDENTITY_LABELS[dimension][index] for index in validation_labels[dimension]]
        actual = [IDENTITY_LABELS[dimension][index] for index in predicted]
        _classification_report(dimension, expected, actual)

    trained_dir.mkdir(parents=True, exist_ok=True)
    model.save(trained_dir / LSTM_MODEL_PATH.name)
    with (trained_dir / LSTM_VOCABULARY_PATH.name).open("w", encoding="utf-8") as file:
        json.dump(vocabulary, file, ensure_ascii=False)

    _identity_lstm_model = model
    _identity_lstm_vocabulary = vocabulary
    print(f"\nIdentity LSTM model saved to {trained_dir / LSTM_MODEL_PATH.name}")


def load_lstm():
    global _identity_lstm_model, _identity_lstm_vocabulary

    if _identity_lstm_model is None:
        if (
            not LSTM_MODEL_PATH.exists()
            or LSTM_MODEL_PATH.stat().st_size == 0
            or not LSTM_VOCABULARY_PATH.exists()
            or LSTM_VOCABULARY_PATH.stat().st_size == 0
        ):
            raise FileNotFoundError(
                "Identity LSTM model or vocabulary is missing. Train it first."
            )
        _identity_lstm_model = _tensorflow().keras.models.load_model(LSTM_MODEL_PATH)
        with LSTM_VOCABULARY_PATH.open("r", encoding="utf-8") as file:
            _identity_lstm_vocabulary = json.load(file)
    return _identity_lstm_model


def _predict_lstm(texts: list[str]) -> list[dict]:
    global _identity_lstm_vocabulary

    model = load_lstm()
    if _identity_lstm_vocabulary is None:
        with LSTM_VOCABULARY_PATH.open("r", encoding="utf-8") as file:
            _identity_lstm_vocabulary = json.load(file)

    probabilities = model.predict(
        _vectorize_identity(texts, _identity_lstm_vocabulary), verbose=0
    )
    rows = []
    for index in range(len(texts)):
        row = {}
        for dimension in DIMENSIONS:
            scores = probabilities[dimension][index]
            best = int(np.argmax(scores))
            row[dimension] = {
                "label": IDENTITY_LABELS[dimension][best],
                "confidence": round(float(scores[best]), 3),
                "method": "lstm",
            }
        rows.append(row)
    return rows


# ---------------------------------------------------------------------------
# BERT (shared multilingual encoder, four linear heads)
# ---------------------------------------------------------------------------

_identity_bert = None
_identity_bert_tokenizer = None
_identity_bert_max_length = None
IDENTITY_BERT_CONFIG_PATH = BERT_DIR / "identity_config.json"
IDENTITY_BERT_WEIGHTS_PATH = BERT_DIR / "model.pt"
IDENTITY_BERT_MAX_LENGTH = int(os.getenv("IDENTITY_BERT_MAX_LENGTH", "64"))


def _torch_and_transformers():
    try:
        import torch
        from transformers import AutoModel, AutoTokenizer
    except ImportError as error:  # pragma: no cover - dependency error path
        raise RuntimeError(
            "PyTorch and Transformers are required for identity BERT."
        ) from error
    return torch, AutoModel, AutoTokenizer


def _build_bert(base_name: str, freeze_layers: int = 0):
    torch, AutoModel, _ = _torch_and_transformers()

    class BertMultiTask(torch.nn.Module):
        def __init__(self, base, label_counts):
            super().__init__()
            self.encoder = base
            hidden = base.config.hidden_size
            self.dropout = torch.nn.Dropout(0.1)
            self.heads = torch.nn.ModuleList(
                [torch.nn.Linear(hidden, count) for count in label_counts]
            )

        def forward(self, input_ids, attention_mask):
            outputs = self.encoder(
                input_ids=input_ids,
                attention_mask=attention_mask,
            )
            pooled = outputs.last_hidden_state[:, 0]
            pooled = self.dropout(pooled)
            return [head(pooled) for head in self.heads]

    encoder = AutoModel.from_pretrained(base_name)
    if freeze_layers > 0:
        for parameter in encoder.embeddings.parameters():
            parameter.requires_grad = False
        for layer in encoder.encoder.layer[:freeze_layers]:
            for parameter in layer.parameters():
                parameter.requires_grad = False

    return BertMultiTask(
        encoder,
        [len(IDENTITY_LABELS[dimension]) for dimension in DIMENSIONS],
    )


def train_bert(
    trained_dir: Path = TRAINED_DIR,
    epochs: int | None = None,
    sample: int | None = None,
    batch_size: int | None = None,
    base_name: str | None = None,
    freeze_layers: int | None = None,
) -> None:
    global _identity_bert, _identity_bert_tokenizer

    torch, _, AutoTokenizer = _torch_and_transformers()
    torch.manual_seed(42)

    train = load_identity_split("train")
    validation = load_identity_split("validation")

    sample = sample or int(os.getenv("IDENTITY_BERT_SAMPLE", "12000"))
    if sample and sample < len(train):
        parts = []
        for _, frame in train.groupby("race", group_keys=False):
            count = max(1, int(round(sample * len(frame) / len(train))))
            parts.append(frame.sample(n=min(len(frame), count), random_state=42))
        train = pd.concat(parts).sample(frac=1, random_state=42).reset_index(drop=True)
        print(f"Using a BERT training sample of {len(train):,} rows.")

    validation_sample = int(os.getenv("IDENTITY_BERT_VALIDATION_SAMPLE", "2000"))
    if validation_sample and validation_sample < len(validation):
        validation = validation.sample(n=validation_sample, random_state=42)
    print(f"Using a BERT validation sample of {len(validation):,} rows.")

    base_name = (
        base_name
        or os.getenv("IDENTITY_BERT_BASE")
        or (str(TRAINED_DIR / "bert_model") if (TRAINED_DIR / "bert_model").exists() else "bert-base-multilingual-cased")
    )
    freeze_layers = (
        freeze_layers
        if freeze_layers is not None
        else int(os.getenv("IDENTITY_BERT_FREEZE_LAYERS", "8"))
    )
    batch_size = batch_size or int(os.getenv("IDENTITY_BERT_BATCH_SIZE", "8"))
    epochs = epochs or int(os.getenv("IDENTITY_BERT_EPOCHS", "1"))

    tokenizer = AutoTokenizer.from_pretrained(base_name)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    def encode(frame):
        return tokenizer(
            frame["text"].fillna("").astype(str).tolist(),
            padding=True,
            truncation=True,
            max_length=IDENTITY_BERT_MAX_LENGTH,
            return_tensors="pt",
        )

    train_encodings = encode(train)
    validation_encodings = encode(validation)
    train_labels = _encode_labels(train)
    validation_labels = _encode_labels(validation)
    train_labels_t = {
        dimension: torch.tensor(train_labels[dimension], dtype=torch.long)
        for dimension in DIMENSIONS
    }

    model = _build_bert(base_name, freeze_layers=freeze_layers).to(device)
    trainable = [parameter for parameter in model.parameters() if parameter.requires_grad]
    optimizer = torch.optim.AdamW(trainable, lr=2e-5)
    criteria = {}
    for dimension in DIMENSIONS:
        weights = _class_weight_vector(
            train_labels[dimension], len(IDENTITY_LABELS[dimension])
        )
        criteria[dimension] = torch.nn.CrossEntropyLoss(
            weight=torch.tensor(weights, dtype=torch.float32, device=device)
        )

    dataset = torch.utils.data.TensorDataset(
        train_encodings["input_ids"],
        train_encodings["attention_mask"],
        *[train_labels_t[dimension] for dimension in DIMENSIONS],
    )
    loader = torch.utils.data.DataLoader(
        dataset, batch_size=batch_size, shuffle=True
    )
    model.train()
    for epoch in range(epochs):
        epoch_loss = 0.0
        for batch_index, batch in enumerate(loader):
            input_ids = batch[0].to(device)
            attention_mask = batch[1].to(device)
            labels = {
                dimension: batch[2 + position].to(device)
                for position, dimension in enumerate(DIMENSIONS)
            }
            optimizer.zero_grad()
            logits = model(input_ids, attention_mask)
            loss = sum(
                criteria[dimension](logits[position], labels[dimension])
                for position, dimension in enumerate(DIMENSIONS)
            )
            loss.backward()
            torch.nn.utils.clip_grad_norm_(trainable, 1.0)
            optimizer.step()
            epoch_loss += float(loss.item())
            if (batch_index + 1) % 50 == 0:
                print(
                    f"identity BERT epoch {epoch + 1}/{epochs} "
                    f"batch {batch_index + 1}/{len(loader)} "
                    f"loss={epoch_loss / (batch_index + 1):.4f}"
                )
        print(
            f"identity BERT epoch {epoch + 1}/{epochs} "
            f"mean loss={epoch_loss / max(1, len(loader)):.4f}"
        )

    model.eval()
    validation_predictions: dict[str, list[int]] = {
        dimension: [] for dimension in DIMENSIONS
    }
    eval_batch_size = max(1, batch_size * 2)
    with torch.no_grad():
        for start in range(0, len(validation_labels["race"]), eval_batch_size):
            input_ids = validation_encodings["input_ids"][
                start:start + eval_batch_size
            ].to(device)
            attention_mask = validation_encodings["attention_mask"][
                start:start + eval_batch_size
            ].to(device)
            logits = model(input_ids, attention_mask)
            for position, dimension in enumerate(DIMENSIONS):
                validation_predictions[dimension].extend(
                    logits[position].argmax(dim=-1).cpu().tolist()
                )
    for dimension in DIMENSIONS:
        predicted_indices = validation_predictions[dimension]
        expected = [
            IDENTITY_LABELS[dimension][index]
            for index in validation_labels[dimension]
        ]
        actual = [IDENTITY_LABELS[dimension][index] for index in predicted_indices]
        _classification_report(dimension, expected, actual)

    BERT_DIR.mkdir(parents=True, exist_ok=True)
    tokenizer.save_pretrained(BERT_DIR)
    torch.save(model.state_dict(), IDENTITY_BERT_WEIGHTS_PATH)
    with IDENTITY_BERT_CONFIG_PATH.open("w", encoding="utf-8") as file:
        json.dump(
            {
                "base_model": base_name,
                "base_model_fallback": "bert-base-multilingual-cased",
                "labels": {dimension: list(labels) for dimension, labels in IDENTITY_LABELS.items()},
                "max_length": IDENTITY_BERT_MAX_LENGTH,
            },
            file,
            indent=2,
        )

    _identity_bert = model
    _identity_bert_tokenizer = tokenizer
    print(f"\nIdentity BERT model saved to {BERT_DIR}")


def load_bert():
    global _identity_bert, _identity_bert_tokenizer, _identity_bert_max_length

    if _identity_bert is None:
        if (
            not IDENTITY_BERT_CONFIG_PATH.exists()
            or not IDENTITY_BERT_WEIGHTS_PATH.exists()
            or IDENTITY_BERT_WEIGHTS_PATH.stat().st_size == 0
        ):
            raise FileNotFoundError("Identity BERT artifacts are missing. Train them first.")
        torch, _, AutoTokenizer = _torch_and_transformers()
        with IDENTITY_BERT_CONFIG_PATH.open("r", encoding="utf-8") as file:
            config = json.load(file)
        # Inference is CPU-only so hosted containers (including ZeroGPU, which
        # emulates torch.cuda) produce predictions identical to local runs.
        device = torch.device("cpu")
        _identity_bert_tokenizer = AutoTokenizer.from_pretrained(BERT_DIR)
        _identity_bert_max_length = int(
            config.get("max_length") or IDENTITY_BERT_MAX_LENGTH
        )
        base_name = config.get("base_model") or "bert-base-multilingual-cased"
        if not Path(base_name).exists():
            # Training machines save an absolute path. Fall back to the local
            # sentiment BERT directory (same architecture) before the hub name.
            local_base = TRAINED_DIR / "bert_model"
            if local_base.exists():
                base_name = str(local_base)
            elif not base_name.startswith("bert-"):
                base_name = config.get(
                    "base_model_fallback", "bert-base-multilingual-cased"
                )
        _identity_bert = _build_bert(base_name).to(device)
        state = torch.load(IDENTITY_BERT_WEIGHTS_PATH, map_location=device)
        _identity_bert.load_state_dict(state)
        _identity_bert.eval()
    return _identity_bert, _identity_bert_tokenizer


def _predict_bert(texts: list[str]) -> list[dict]:
    torch, _, _ = _torch_and_transformers()
    model, tokenizer = load_bert()
    device = next(model.parameters()).device
    encodings = tokenizer(
        [str(text or "") for text in texts],
        padding=True,
        truncation=True,
        max_length=_identity_bert_max_length or IDENTITY_BERT_MAX_LENGTH,
        return_tensors="pt",
    )
    rows = [{} for _ in texts]
    batch_size = int(os.getenv("IDENTITY_BERT_BATCH_SIZE", "8"))
    with torch.no_grad():
        for start in range(0, len(texts), batch_size):
            logits = model(
                encodings["input_ids"][start:start + batch_size].to(device),
                encodings["attention_mask"][start:start + batch_size].to(device),
            )
            for position, dimension in enumerate(DIMENSIONS):
                probabilities = torch.softmax(logits[position], dim=-1).cpu()
                for offset in range(probabilities.shape[0]):
                    best = int(probabilities[offset].argmax())
                    rows[start + offset][dimension] = {
                        "label": IDENTITY_LABELS[dimension][best],
                        "confidence": round(float(probabilities[offset][best]), 3),
                        "method": "bert",
                    }
    return rows


# ---------------------------------------------------------------------------
# Public prediction API
# ---------------------------------------------------------------------------


def available_identity_models() -> dict[str, bool]:
    return {
        "rule_based": True,
        "tfidf": TFIDF_VECTORIZER_PATH.exists() and TFIDF_MODELS_PATH.exists(),
        "lstm": LSTM_MODEL_PATH.exists() and LSTM_VOCABULARY_PATH.exists(),
        "bert": IDENTITY_BERT_CONFIG_PATH.exists() and IDENTITY_BERT_WEIGHTS_PATH.exists(),
    }


def predict_identity(texts: list[str], model: str = "tfidf") -> tuple[list[dict], str]:
    """Predict identity dimensions for each comment.

    Returns ``(rows, identity_model_used)``.  Hinglish comments always use the
    keyword lexicon; English comments use the requested trained model with a
    keyword fallback when artifacts are unavailable.
    """

    if not texts:
        return [], "keyword"

    requested = (model or "tfidf").lower()
    used = requested
    try:
        if requested == "lstm":
            rows = _predict_lstm(texts)
        elif requested == "bert":
            rows = _predict_bert(texts)
        elif requested == "rule_based":
            rows = [rule_predict(text) for text in texts]
        else:
            rows = _predict_tfidf(texts)
    except Exception as error:  # noqa: BLE001 - identity must never block an analysis
        print(f"Identity model '{requested}' unavailable ({error}); using keywords.")
        rows = [rule_predict(text) for text in texts]
        used = "keyword_fallback"

    assist = os.getenv("IDENTITY_KEYWORD_ASSIST", "true").lower() in {"1", "true", "yes"}
    languages = [detect_language(text) for text in texts]

    for row in rows:
        _calibrate(row)

    if requested != "rule_based":
        for text, row, language in zip(texts, rows, languages):
            keywords = rule_predict(text)
            if language == "hinglish":
                for dimension in DIMENSIONS:
                    if keywords[dimension]["label"] != "none":
                        row[dimension] = keywords[dimension]
                    else:
                        row[dimension] = {
                            "label": "none",
                            "confidence": 0.0,
                            "method": "keyword",
                        }
            elif assist:
                # The trained models are conservative, especially the capped
                # BERT head.  Let clear bilingual keywords fill in ``none``.
                for dimension in DIMENSIONS:
                    label = keywords[dimension]["label"]
                    if row[dimension]["label"] == "none" and label not in {"none", "other"}:
                        row[dimension] = keywords[dimension]

    for text, row, language in zip(texts, rows, languages):
        if language != "hinglish":
            _apply_context_guard(text, row)

    for row in rows:
        _calibrate(row)

    return rows, used


def summarize_identity(
    identity_rows: list[dict],
    sentiment_labels: list[str],
) -> dict:
    """Aggregate identity predictions, including sentiment per target group."""

    total = len(identity_rows)
    summary: dict = {}
    targets: list[dict] = []

    for dimension in DIMENSIONS:
        counts = {label: 0 for label in IDENTITY_LABELS[dimension]}
        sentiment_by_group: dict[str, dict[str, int]] = {}
        for row, sentiment in zip(identity_rows, sentiment_labels):
            label = row.get(dimension, {}).get("label", "none")
            if label not in counts:
                label = "none"
            counts[label] += 1
            if label != "none":
                bucket = sentiment_by_group.setdefault(
                    label,
                    {"positive": 0, "neutral": 0, "negative": 0},
                )
                bucket[sentiment] = bucket.get(sentiment, 0) + 1

        percentages = {
            label: round(count / total * 100, 1) if total else 0.0
            for label, count in counts.items()
        }
        for label, count in counts.items():
            if label != "none" and count:
                targets.append(
                    {
                        "dimension": dimension,
                        "label": label,
                        "display": DISPLAY_LABELS[dimension].get(label, label),
                        "count": count,
                        "percentage": round(count / total * 100, 1) if total else 0.0,
                    }
                )

        summary[dimension] = {
            "counts": counts,
            "percentages": percentages,
            "sentiment_by_group": sentiment_by_group,
            "display_labels": DISPLAY_LABELS[dimension],
        }

    targets.sort(key=lambda item: item["count"], reverse=True)
    summary["targets"] = targets
    summary["total_comments"] = total
    return summary
