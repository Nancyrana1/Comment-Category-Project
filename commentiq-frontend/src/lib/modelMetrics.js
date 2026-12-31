// Held-out evaluation results reproduced from the shipped artifacts and
// documented in backend/TRAINING.md. These are real test-set numbers, not
// targets or marketing estimates.

export const SENTIMENT_DATASET = {
  language: "Hinglish",
  total: 3190,
  train: 2870,
  test: 320,
  videos: 23,
  testVideos: 5,
  source: "backend/data/dataset_final.csv",
};

export const IDENTITY_DATASET = {
  language: "English",
  total: 197824,
  train: 158259,
  validation: 19782,
  test: 19783,
  source: "comment_train.csv → backend/data/identity/",
};

export const SENTIMENT_METRICS = [
  {
    id: "rule_based",
    name: "Rule-based",
    accuracy: 0.581,
    macro: { precision: 0.629, recall: 0.496, f1: 0.469 },
    weightedF1: 0.537,
    perClass: {
      negative: { precision: 0.556, recall: 0.081, f1: 0.141 },
      neutral: { precision: 0.5, recall: 0.914, f1: 0.646 },
      positive: { precision: 0.831, recall: 0.492, f1: 0.618 },
    },
  },
  {
    id: "tfidf",
    name: "TF-IDF + Logistic Regression",
    accuracy: 0.703,
    macro: { precision: 0.671, recall: 0.679, f1: 0.672 },
    weightedF1: 0.707,
    perClass: {
      negative: { precision: 0.467, recall: 0.565, f1: 0.511 },
      neutral: { precision: 0.743, recall: 0.656, f1: 0.697 },
      positive: { precision: 0.803, recall: 0.815, f1: 0.809 },
    },
  },
  {
    id: "lstm",
    name: "BiLSTM",
    accuracy: 0.678,
    macro: { precision: 0.646, recall: 0.636, f1: 0.635 },
    weightedF1: 0.674,
    perClass: {
      negative: { precision: 0.466, recall: 0.435, f1: 0.45 },
      neutral: { precision: 0.784, recall: 0.625, f1: 0.696 },
      positive: { precision: 0.688, recall: 0.846, f1: 0.759 },
    },
  },
  {
    id: "bert",
    name: "Multilingual BERT",
    accuracy: 0.641,
    macro: { precision: 0.602, recall: 0.602, f1: 0.597 },
    weightedF1: 0.644,
    perClass: {
      negative: { precision: 0.338, recall: 0.419, f1: 0.374 },
      neutral: { precision: 0.723, recall: 0.57, f1: 0.638 },
      positive: { precision: 0.746, recall: 0.815, f1: 0.779 },
    },
  },
];

export const IDENTITY_DIMENSIONS = [
  { id: "race", label: "Race" },
  { id: "religion", label: "Religion" },
  { id: "gender", label: "Gender" },
  { id: "disability", label: "Disability" },
];

// Macro precision / recall / F1 across all classes in each dimension's test
// split (the `none` class included). Accuracy is shown per dimension because it
// is dominated by `none`; macro F1 is the better signal for rare groups.
export const IDENTITY_METRICS = [
  {
    id: "rule_based",
    name: "Rule-based",
    trainingRows: "Not trained",
    testRows: "Not scored",
    note: "Bilingual keyword fallback for Hinglish identity references. It is a heuristic baseline, so no held-out score is reported.",
    dimensions: null,
    macroAvg: null,
  },
  {
    id: "tfidf",
    name: "TF-IDF + Logistic Regression",
    trainingRows: "158,259",
    testRows: "19,783",
    note: "Strongest identity model on the held-out split. The `none` class dominates accuracy, so check macro F1 for rare groups.",
    dimensions: {
      race: { accuracy: 0.94, precision: 0.55, recall: 0.68, f1: 0.6 },
      religion: { accuracy: 0.97, precision: 0.64, recall: 0.55, f1: 0.56 },
      gender: { accuracy: 0.92, precision: 0.52, recall: 0.62, f1: 0.56 },
      disability: { accuracy: 0.98, precision: 0.67, recall: 0.78, f1: 0.71 },
    },
    macroAvg: { precision: 0.595, recall: 0.658, f1: 0.608 },
  },
  {
    id: "lstm",
    name: "BiLSTM (shared encoder, 4 heads)",
    trainingRows: "60,000",
    testRows: "19,783",
    note: "Trained on a 60,000-row cap for 6 epochs. Adds sequence context but is less precise on rare groups.",
    dimensions: {
      race: { accuracy: 0.79, precision: 0.29, recall: 0.51, f1: 0.32 },
      religion: { accuracy: 0.75, precision: 0.2, recall: 0.35, f1: 0.21 },
      gender: { accuracy: 0.77, precision: 0.28, recall: 0.43, f1: 0.3 },
      disability: { accuracy: 0.93, precision: 0.54, recall: 0.71, f1: 0.56 },
    },
    macroAvg: { precision: 0.33, recall: 0.5, f1: 0.35 },
  },
  {
    id: "bert",
    name: "Multilingual BERT (frozen encoder)",
    trainingRows: "1,500",
    testRows: "2,000",
    note: "Experimental capped CPU run: frozen encoder, 64-token inputs, 1,500 training rows, scored on a 2,000-row test sample. Not a full fine-tune.",
    dimensions: {
      race: { accuracy: 0.84, precision: 0.16, recall: 0.16, f1: 0.16 },
      religion: { accuracy: 0.8, precision: 0.13, recall: 0.16, f1: 0.13 },
      gender: { accuracy: 0.71, precision: 0.2, recall: 0.2, f1: 0.19 },
      disability: { accuracy: 0.98, precision: 0.49, recall: 0.5, f1: 0.5 },
    },
    macroAvg: { precision: 0.25, recall: 0.26, f1: 0.25 },
  },
];

export const SENTIMENT_BY_MODEL = Object.fromEntries(
  SENTIMENT_METRICS.map((model) => [model.id, model])
);

export const IDENTITY_BY_MODEL = Object.fromEntries(
  IDENTITY_METRICS.map((model) => [model.id, model])
);

export function formatAccuracy(value) {
  return `${(Number(value) * 100).toFixed(1)}%`;
}

export function formatScore(value, digits = 3) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : "—";
}
