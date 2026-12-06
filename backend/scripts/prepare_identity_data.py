"""Prepare the English identity/target dataset from comment_train.csv.

The repository-level ``comment_train.csv`` contains 198,000 English comments
annotated with four identity dimensions (race, religion, gender, disability)
plus an unexplained numeric label (0-3).  The numeric label is deliberately
ignored here: it is not a sentiment label and its meaning is undocumented.

Each dimension is normalised into a small, documented label space and missing
values are treated as ``none`` (the source already uses the literal string
``none`` for many rows).  The script writes train/validation/test splits under
``backend/data/identity/``.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = BACKEND_DIR.parent / "comment_train.csv"
DEFAULT_OUTPUT_DIR = BACKEND_DIR / "data" / "identity"

RACE_LABELS = ("none", "white", "black", "asian", "latino", "other")
RELIGION_LABELS = (
    "none",
    "christian",
    "muslim",
    "jewish",
    "hindu",
    "buddhist",
    "atheist",
    "other",
)
GENDER_LABELS = ("none", "male", "female", "transgender", "other")
DISABILITY_LABELS = ("none", "disability")

IDENTITY_LABELS = {
    "race": RACE_LABELS,
    "religion": RELIGION_LABELS,
    "gender": GENDER_LABELS,
    "disability": DISABILITY_LABELS,
}


def _normalise_dimension(series: pd.Series, allowed: tuple[str, ...]) -> pd.Series:
    values = series.astype("object").where(series.notna(), "none")
    values = values.astype(str).str.strip().str.lower()
    values = values.replace({"": "none", "nan": "none", "false": "none", "true": "disability"})
    return values.where(values.isin(allowed), "other")


def build_dataset(source_path: Path) -> pd.DataFrame:
    if not source_path.exists() or source_path.stat().st_size == 0:
        raise FileNotFoundError(f"Identity source dataset is missing: {source_path}")

    source = pd.read_csv(
        source_path,
        usecols=["comment", "race", "religion", "gender", "disability"],
    )
    source = source.rename(columns={"comment": "text"})
    source["text"] = source["text"].fillna("").astype(str).str.strip()
    source = source[source["text"].str.len() >= 2]

    for dimension, allowed in IDENTITY_LABELS.items():
        source[dimension] = _normalise_dimension(source[dimension], allowed)

    source = source.drop_duplicates(subset=["text"]).reset_index(drop=True)
    return source[["text", *IDENTITY_LABELS]]


def split_dataset(
    dataset: pd.DataFrame,
    output_dir: Path,
    seed: int = 42,
) -> dict[str, int]:
    from sklearn.model_selection import train_test_split

    train, remainder = train_test_split(dataset, test_size=0.20, random_state=seed)
    validation, test = train_test_split(remainder, test_size=0.50, random_state=seed)

    output_dir.mkdir(parents=True, exist_ok=True)
    counts = {}
    for name, frame in (("train", train), ("validation", validation), ("test", test)):
        path = output_dir / f"{name}.csv"
        frame.to_csv(path, index=False, encoding="utf-8")
        counts[name] = len(frame)
    return counts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    dataset = build_dataset(args.source)
    full_path = args.output_dir / "dataset.csv"
    args.output_dir.mkdir(parents=True, exist_ok=True)
    dataset.to_csv(full_path, index=False, encoding="utf-8")

    counts = split_dataset(dataset, args.output_dir, seed=args.seed)
    print(f"Wrote {len(dataset):,} identity rows to {args.output_dir}")
    for split, count in counts.items():
        print(f"  {split}: {count:,}")
    for dimension, labels in IDENTITY_LABELS.items():
        distribution = dataset[dimension].value_counts().reindex(labels, fill_value=0)
        print(f"  {dimension}: {distribution.to_dict()}")


if __name__ == "__main__":
    sys.exit(main())
