from pathlib import Path
import pickle

import numpy as np
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

from models.training_data import LABELS, load_training_data, split_training_data
from utils.preprocess import clean_hinglish, extract_features


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "dataset_final.csv"
TRAINED_DIR = BASE_DIR / "trained"
VECTORIZER_PATH = TRAINED_DIR / "tfidf_vectorizer.pkl"
CLASSIFIER_PATH = TRAINED_DIR / "tfidf_classifier.pkl"

_vectorizer = None
_classifier = None


def _extra_features(texts: list[str], likes: list[int]) -> csr_matrix:
    features = [
        list(extract_features(text, like).values())
        for text, like in zip(texts, likes)
    ]
    return csr_matrix(np.asarray(features, dtype=np.float64))


def train(data_path: Path = DATA_PATH, trained_dir: Path = TRAINED_DIR) -> None:
    data = load_training_data(data_path)
    train_data, test_data = split_training_data(data)

    vectorizer = TfidfVectorizer(
        max_features=15000,
        ngram_range=(1, 2),
        min_df=2,
        sublinear_tf=True,
    )
    train_tfidf = vectorizer.fit_transform(
        train_data["text"].map(clean_hinglish)
    )
    test_tfidf = vectorizer.transform(test_data["text"].map(clean_hinglish))

    train_features = hstack(
        [
            train_tfidf,
            _extra_features(
                train_data["text"].tolist(), train_data["likes"].tolist()
            ),
        ]
    ).tocsr()
    test_features = hstack(
        [
            test_tfidf,
            _extra_features(
                test_data["text"].tolist(), test_data["likes"].tolist()
            ),
        ]
    ).tocsr()

    classifier = LogisticRegression(
        max_iter=1000,
        C=1.0,
        class_weight="balanced",
    )
    classifier.fit(train_features, train_data["label"])

    predictions = classifier.predict(test_features)
    print(
        classification_report(
            test_data["label"],
            predictions,
            labels=LABELS,
            zero_division=0,
        )
    )

    trained_dir.mkdir(parents=True, exist_ok=True)
    with (trained_dir / VECTORIZER_PATH.name).open("wb") as file:
        pickle.dump(vectorizer, file)
    with (trained_dir / CLASSIFIER_PATH.name).open("wb") as file:
        pickle.dump(classifier, file)

    global _vectorizer, _classifier
    _vectorizer = vectorizer
    _classifier = classifier
    print(f"TF-IDF artifacts saved to {trained_dir}")


def load_model():
    global _vectorizer, _classifier

    if _vectorizer is None or _classifier is None:
        if (
            not VECTORIZER_PATH.exists()
            or VECTORIZER_PATH.stat().st_size == 0
            or not CLASSIFIER_PATH.exists()
            or CLASSIFIER_PATH.stat().st_size == 0
        ):
            raise FileNotFoundError(
                "TF-IDF artifacts are missing or empty. Train the model first."
            )

        with VECTORIZER_PATH.open("rb") as file:
            _vectorizer = pickle.load(file)
        with CLASSIFIER_PATH.open("rb") as file:
            _classifier = pickle.load(file)

    return _vectorizer, _classifier


def predict(texts: list[str], likes: list[int] | None = None) -> list[dict]:
    if likes is None:
        likes = [0] * len(texts)
    if len(likes) != len(texts):
        raise ValueError("texts and likes must have the same number of items")
    if not texts:
        return []

    vectorizer, classifier = load_model()
    normalized_texts = [str(text or "") for text in texts]
    tfidf_features = vectorizer.transform(
        [clean_hinglish(text) for text in normalized_texts]
    )
    features = hstack(
        [
            tfidf_features,
            _extra_features(normalized_texts, likes),
        ]
    ).tocsr()

    probabilities = classifier.predict_proba(features)
    predictions = classifier.classes_[probabilities.argmax(axis=1)]
    return [
        {
            "label": str(predictions[index]),
            "confidence": round(float(probabilities[index].max()), 3),
        }
        for index in range(len(predictions))
    ]


if __name__ == "__main__":
    train()
