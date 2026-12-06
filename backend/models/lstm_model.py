import json
from pathlib import Path

import numpy as np
from sklearn.metrics import classification_report

from models.training_data import LABELS, load_training_data, split_training_data
from utils.preprocess import clean_hinglish


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "dataset_final.csv"
TRAINED_DIR = BASE_DIR / "trained"
MODEL_PATH = TRAINED_DIR / "lstm_model.keras"
VOCABULARY_PATH = TRAINED_DIR / "lstm_vocabulary.json"

MAX_VOCABULARY = 20000
SEQUENCE_LENGTH = 120
_model = None
_vocabulary = None


def _tensorflow():
    try:
        import tensorflow as tf
    except ImportError as error:
        raise RuntimeError(
            "TensorFlow is required for LSTM. Install backend requirements first."
        ) from error
    return tf


def train(data_path: Path = DATA_PATH, trained_dir: Path = TRAINED_DIR) -> None:
    global _model, _vocabulary

    data = load_training_data(data_path)
    train_data, test_data = split_training_data(data)
    tf = _tensorflow()
    tf.keras.utils.set_random_seed(42)

    train_texts = [clean_hinglish(text) for text in train_data["text"]]
    test_texts = [clean_hinglish(text) for text in test_data["text"]]
    label_indices = {label: index for index, label in enumerate(LABELS)}
    train_labels = np.asarray(
        [label_indices[label] for label in train_data["label"]],
        dtype=np.int32,
    )
    test_labels = np.asarray(
        [label_indices[label] for label in test_data["label"]],
        dtype=np.int32,
    )

    vectorizer = tf.keras.layers.TextVectorization(
        max_tokens=MAX_VOCABULARY,
        output_mode="int",
        output_sequence_length=SEQUENCE_LENGTH,
        standardize=None,
        split="whitespace",
    )
    vectorizer.adapt(train_texts)
    vocabulary = vectorizer.get_vocabulary()
    train_sequences = vectorizer(tf.constant(train_texts)).numpy()
    test_sequences = vectorizer(tf.constant(test_texts)).numpy()

    inputs = tf.keras.Input(
        shape=(SEQUENCE_LENGTH,),
        dtype=tf.int32,
        name="comment_tokens",
    )
    embeddings = tf.keras.layers.Embedding(
        input_dim=len(vocabulary),
        output_dim=64,
        mask_zero=True,
    )(inputs)
    sequence = tf.keras.layers.Bidirectional(tf.keras.layers.LSTM(32))(embeddings)
    sequence = tf.keras.layers.Dropout(0.3)(sequence)
    sequence = tf.keras.layers.Dense(32, activation="relu")(sequence)
    outputs = tf.keras.layers.Dense(len(LABELS), activation="softmax")(sequence)
    model = tf.keras.Model(inputs=inputs, outputs=outputs)
    model.compile(
        optimizer="adam",
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    class_counts = np.bincount(train_labels, minlength=len(LABELS))
    class_weights = {
        index: len(train_labels) / (len(LABELS) * count)
        for index, count in enumerate(class_counts)
    }
    model.fit(
        train_sequences,
        train_labels,
        validation_data=(test_sequences, test_labels),
        epochs=12,
        batch_size=32,
        class_weight=class_weights,
        callbacks=[
            tf.keras.callbacks.EarlyStopping(
                monitor="val_loss",
                patience=2,
                restore_best_weights=True,
            )
        ],
        verbose=2,
    )

    probabilities = model.predict(test_sequences, verbose=0)
    predictions = [LABELS[index] for index in probabilities.argmax(axis=1)]
    expected = [LABELS[index] for index in test_labels]
    print(
        classification_report(
            expected,
            predictions,
            labels=LABELS,
            zero_division=0,
        )
    )

    trained_dir.mkdir(parents=True, exist_ok=True)
    model.save(trained_dir / MODEL_PATH.name)
    with (trained_dir / VOCABULARY_PATH.name).open("w", encoding="utf-8") as file:
        json.dump(vocabulary, file, ensure_ascii=False)
    _model = model
    _vocabulary = vocabulary
    print(f"LSTM model saved to {trained_dir / MODEL_PATH.name}")


def load_model():
    global _model, _vocabulary

    if _model is None:
        if (
            not MODEL_PATH.exists()
            or MODEL_PATH.stat().st_size == 0
            or not VOCABULARY_PATH.exists()
            or VOCABULARY_PATH.stat().st_size == 0
        ):
            raise FileNotFoundError(
                "LSTM model or vocabulary is missing or empty. Train the model first."
            )
        _model = _tensorflow().keras.models.load_model(MODEL_PATH)
        with VOCABULARY_PATH.open("r", encoding="utf-8") as file:
            _vocabulary = json.load(file)
    return _model


def _vectorize(texts: list[str], vocabulary: list[str]) -> np.ndarray:
    token_ids = {token: index for index, token in enumerate(vocabulary)}
    sequences = []
    for text in texts:
        tokens = clean_hinglish(str(text or "")).split()[:SEQUENCE_LENGTH]
        sequence = [token_ids.get(token, 1) for token in tokens]
        sequence.extend([0] * (SEQUENCE_LENGTH - len(sequence)))
        sequences.append(sequence)
    return np.asarray(sequences, dtype=np.int32)


def predict(texts: list[str], likes: list[int] | None = None) -> list[dict]:
    global _vocabulary

    if likes is not None and len(likes) != len(texts):
        raise ValueError("texts and likes must have the same number of items")
    if not texts:
        return []

    model = load_model()
    if _vocabulary is None:
        with VOCABULARY_PATH.open("r", encoding="utf-8") as file:
            _vocabulary = json.load(file)

    probabilities = model.predict(_vectorize(texts, _vocabulary), verbose=0)
    predictions = probabilities.argmax(axis=1)
    return [
        {
            "label": LABELS[int(predictions[index])],
            "confidence": round(float(probabilities[index].max()), 3),
        }
        for index in range(len(texts))
    ]


if __name__ == "__main__":
    train()