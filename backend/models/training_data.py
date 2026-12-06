from pathlib import Path

import pandas as pd
from sklearn.model_selection import GroupShuffleSplit, train_test_split


LABELS = ("negative", "neutral", "positive")


def load_training_data(data_path: Path) -> pd.DataFrame:
    if not data_path.exists() or data_path.stat().st_size == 0:
        raise ValueError(
            f"Training data is missing or empty: {data_path}. "
            "Provide manually labeled YouTube comments first."
        )

    data = pd.read_csv(data_path)
    required_columns = {"text", "label", "label_source"}
    missing_columns = required_columns - set(data.columns)
    if missing_columns:
        raise ValueError(
            f"Training data is missing required columns: {sorted(missing_columns)}"
        )

    data["text"] = data["text"].fillna("").astype(str)
    data["label"] = data["label"].fillna("").astype(str).str.strip().str.lower()
    data["label_source"] = (
        data["label_source"].fillna("").astype(str).str.strip().str.lower()
    )
    if "likes" not in data.columns:
        data["likes"] = 0
    data["likes"] = pd.to_numeric(data["likes"], errors="coerce").fillna(0).clip(lower=0)

    data = data[data["text"].str.strip().ne("")].copy()
    if not data["label_source"].eq("human").all():
        raise ValueError(
            "Training data contains unverified labels. Manually review comments "
            "and set label_source to 'human' before training."
        )

    found_labels = set(data["label"])
    if found_labels != set(LABELS):
        raise ValueError(
            "Training labels must contain exactly positive, neutral, and negative; "
            f"found {sorted(found_labels)}."
        )

    label_counts = data["label"].value_counts()
    if label_counts.min() < 5:
        raise ValueError("At least five human-labeled comments per sentiment are required.")

    return data


def split_training_data(data: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    has_video_groups = (
        "video_id" in data.columns
        and data["video_id"].notna().all()
        and data["video_id"].astype(str).str.strip().ne("").all()
        and data["video_id"].nunique() >= 5
    )

    if has_video_groups:
        splitter = GroupShuffleSplit(n_splits=100, test_size=0.20, random_state=42)
        for train_indices, test_indices in splitter.split(
            data, groups=data["video_id"]
        ):
            train_data = data.iloc[train_indices]
            test_data = data.iloc[test_indices]
            if (
                set(train_data["label"]) == set(LABELS)
                and set(test_data["label"]) == set(LABELS)
            ):
                print("Using a video-level holdout for evaluation.")
                return train_data, test_data
        raise ValueError(
            "Could not create a video-level holdout containing all three "
            "sentiments. Add more labeled videos with class coverage."
        )

    train_data, test_data = train_test_split(
        data,
        test_size=0.20,
        random_state=42,
        stratify=data["label"],
    )
    print("Warning: no usable video groups; evaluation is a comment-level split.")
    return train_data, test_data
