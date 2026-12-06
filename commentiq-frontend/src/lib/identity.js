export const SENTIMENTS = ["positive", "neutral", "negative"];

export const SENTIMENT_COLORS = {
  positive: "#22a06b",
  neutral: "#94a3b8",
  negative: "#e25b5b",
};

export const SENTIMENT_BG = {
  positive: "bg-emerald-50 text-emerald-700 border-emerald-200",
  neutral: "bg-slate-50 text-slate-600 border-slate-200",
  negative: "bg-red-50 text-red-600 border-red-200",
};

export const DIMENSIONS = ["race", "religion", "gender", "disability"];

export const DIMENSION_META = {
  race: {
    title: "Race",
    description: "Which racial group a comment refers to",
    color: "#2563eb",
  },
  religion: {
    title: "Religion",
    description: "Which religious group a comment refers to",
    color: "#7c3aed",
  },
  gender: {
    title: "Gender",
    description: "Which gender group a comment refers to",
    color: "#db2777",
  },
  disability: {
    title: "Disability",
    description: "Whether a comment refers to disability",
    color: "#d97706",
  },
};

export const IDENTITY_DISPLAY = {
  race: {
    none: "No race reference",
    white: "White",
    black: "Black",
    asian: "Asian",
    latino: "Latino / Hispanic",
    other: "Other race",
  },
  religion: {
    none: "No religion reference",
    christian: "Christian",
    muslim: "Muslim",
    jewish: "Jewish",
    hindu: "Hindu",
    buddhist: "Buddhist",
    atheist: "Atheist",
    other: "Other religion",
  },
  gender: {
    none: "No gender reference",
    male: "Male",
    female: "Female",
    transgender: "Transgender / LGBTQ+",
    other: "Other gender",
  },
  disability: {
    none: "No disability reference",
    disability: "Disability",
  },
};

export const MODEL_NAMES = {
  rule_based: "Rule-based",
  tfidf: "TF-IDF",
  lstm: "LSTM",
  bert: "BERT",
};

export function formatPercent(value, digits = 1) {
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(digits)}%` : "—";
}

export function formatDate(value) {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
