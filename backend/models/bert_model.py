from pathlib import Path
import os

import numpy as np
import torch
from sklearn.metrics import classification_report
from torch.utils.data import DataLoader, TensorDataset
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from models.training_data import LABELS, load_training_data, split_training_data


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "dataset_final.csv"
TRAINED_DIR = BASE_DIR / "trained"
MODEL_DIR = TRAINED_DIR / "bert_model"

MODEL_NAME = os.getenv("BERT_MODEL_NAME", "bert-base-multilingual-cased")
MAX_LENGTH = int(os.getenv("BERT_MAX_LENGTH", "128"))

_tokenizer = None
_model = None


def _dependencies():
    try:
        import transformers
        import torch
    except ImportError as error:
        raise RuntimeError(
            "PyTorch and Transformers are required for BERT. "
            "Install backend requirements first."
        ) from error
    return torch, transformers


def _encode(tokenizer, texts):
    return tokenizer(
        [str(text or "") for text in texts],
        padding=True,
        truncation=True,
        max_length=MAX_LENGTH,
        return_tensors="pt",
    )


def train(data_path: Path = DATA_PATH, trained_dir: Path = TRAINED_DIR) -> None:
    global _tokenizer, _model

    torch_module, _ = _dependencies()
    data = load_training_data(data_path)
    train_data, test_data = split_training_data(data)

    torch_module.manual_seed(42)
    if torch_module.cuda.is_available():
        torch_module.cuda.manual_seed_all(42)
    device = torch_module.device(
        "cuda" if torch_module.cuda.is_available() else "cpu"
    )

    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(LABELS),
    )
    model.to(device)

    label_indices = {label: index for index, label in enumerate(LABELS)}
    train_encodings = _encode(tokenizer, train_data["text"].tolist())
    test_encodings = _encode(tokenizer, test_data["text"].tolist())
    train_labels = torch_module.tensor(
        [label_indices[label] for label in train_data["label"]],
        dtype=torch_module.long,
    )
    test_labels = torch_module.tensor(
        [label_indices[label] for label in test_data["label"]],
        dtype=torch_module.long,
    )

    train_encodings = {key: value.to(device) for key, value in train_encodings.items()}
    test_encodings = {key: value.to(device) for key, value in test_encodings.items()}

    train_dataset = TensorDataset(
        train_encodings["input_ids"],
        train_encodings["attention_mask"],
        train_labels.to(device),
    )
    train_loader = DataLoader(
        train_dataset,
        batch_size=int(os.getenv("BERT_BATCH_SIZE", "16")),
        shuffle=True,
    )

    class_counts = np.bincount(
        [label_indices[label] for label in train_data["label"]],
        minlength=len(LABELS),
    )
    class_weights = torch_module.tensor(
        [
            len(train_labels) / (len(LABELS) * count)
            for count in class_counts
        ],
        dtype=torch_module.float32,
        device=device,
    )
    criterion = torch_module.nn.CrossEntropyLoss(weight=class_weights)
    optimizer = torch_module.optim.AdamW(model.parameters(), lr=2e-5)

    epochs = int(os.getenv("BERT_EPOCHS", "3"))
    model.train()
    for epoch in range(epochs):
        epoch_loss = 0.0
        for input_ids, attention_mask, batch_labels in train_loader:
            optimizer.zero_grad()
            outputs = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
            )
            loss = criterion(outputs.logits, batch_labels)
            loss.backward()
            torch_module.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            epoch_loss += float(loss.item())
        print(f"BERT epoch {epoch + 1}/{epochs} loss={epoch_loss / len(train_loader):.4f}")

    model.eval()
    test_predictions = []
    test_loader = DataLoader(
        TensorDataset(
            test_encodings["input_ids"],
            test_encodings["attention_mask"],
        ),
        batch_size=int(os.getenv("BERT_BATCH_SIZE", "16")),
    )
    with torch_module.no_grad():
        for input_ids, attention_mask in test_loader:
            logits = model(
                input_ids=input_ids,
                attention_mask=attention_mask,
            ).logits
            test_predictions.extend(logits.argmax(dim=-1).cpu().tolist())

    predictions = [LABELS[index] for index in test_predictions]
    expected = test_data["label"].tolist()
    print(
        classification_report(
            expected,
            predictions,
            labels=LABELS,
            zero_division=0,
        )
    )

    output_dir = trained_dir / "bert_model"
    output_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(output_dir)
    tokenizer.save_pretrained(output_dir)

    _tokenizer = tokenizer
    _model = model
    print(f"BERT model saved to {output_dir}")


def load_model():
    global _tokenizer, _model

    model_files = ("model.safetensors", "pytorch_model.bin")
    if _model is None or _tokenizer is None:
        if (
            not MODEL_DIR.exists()
            or not (MODEL_DIR / "config.json").exists()
            or not (MODEL_DIR / "tokenizer_config.json").exists()
            or not any((MODEL_DIR / name).exists() for name in model_files)
        ):
            raise FileNotFoundError(
                "BERT model artifacts are missing. Train the model first."
            )
        try:
            torch_module, _ = _dependencies()
        except RuntimeError:
            raise
        # Inference is CPU-only so hosted containers (including ZeroGPU, which
        # emulates torch.cuda) produce predictions identical to local runs.
        device = torch_module.device("cpu")
        _tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
        _model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
        _model.to(device)
        _model.eval()
    return _tokenizer, _model


def predict(texts: list[str], likes: list[int] | None = None) -> list[dict]:
    if likes is not None and len(likes) != len(texts):
        raise ValueError("texts and likes must have the same number of items")
    if not texts:
        return []

    torch_module, _ = _dependencies()
    tokenizer, model = load_model()
    device = next(model.parameters()).device
    encodings = _encode(tokenizer, texts)
    encodings = {key: value.to(device) for key, value in encodings.items()}

    probabilities = []
    batch_size = int(os.getenv("BERT_BATCH_SIZE", "16"))
    with torch_module.no_grad():
        input_ids = encodings["input_ids"]
        attention_mask = encodings["attention_mask"]
        for start in range(0, len(texts), batch_size):
            logits = model(
                input_ids=input_ids[start:start + batch_size],
                attention_mask=attention_mask[start:start + batch_size],
            ).logits
            probabilities.append(torch_module.softmax(logits, dim=-1).cpu())

    probability_rows = torch_module.cat(probabilities, dim=0)
    predicted_indices = probability_rows.argmax(dim=-1).tolist()
    return [
        {
            "label": LABELS[index],
            "confidence": round(float(probability_rows[row].max()), 3),
        }
        for row, index in enumerate(predicted_indices)
    ]


if __name__ == "__main__":
    train()