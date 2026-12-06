"""Train the identity/target-group models (TF-IDF, LSTM, BERT)."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from models import identity_model


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--model",
        choices=("tfidf", "lstm", "bert", "all"),
        default="tfidf",
        help="Which identity model to train (default: tfidf).",
    )
    parser.add_argument("--sample", type=int, default=None, help="Cap training rows.")
    parser.add_argument("--epochs", type=int, default=None)
    parser.add_argument("--batch-size", type=int, default=None, help="BERT batch size.")
    args = parser.parse_args()

    models = ["tfidf", "lstm", "bert"] if args.model == "all" else [args.model]
    for model in models:
        print(f"\n=== Training identity {model} ===")
        if model == "tfidf":
            identity_model.train_tfidf()
        elif model == "lstm":
            identity_model.train_lstm(epochs=args.epochs, sample=args.sample)
        else:
            identity_model.train_bert(
                epochs=args.epochs,
                sample=args.sample,
                batch_size=args.batch_size,
            )


if __name__ == "__main__":
    main()
