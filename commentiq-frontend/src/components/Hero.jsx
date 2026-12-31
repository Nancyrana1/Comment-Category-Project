import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

import Dashboard from "./Dashboard";
import { MODEL_NAMES } from "../lib/identity";
import {
  SAMPLE_VIDEO_LABEL,
  SAMPLE_VIDEO_URL,
  youtubeUrlError,
} from "../lib/youtube";

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const MODELS = [
  {
    id: "tfidf",
    label: "TF-IDF",
    tag: "Recommended",
    desc: "Default model — trained TF-IDF + logistic regression. 70.3% accuracy and 0.67 macro F1 on the 320-comment held-out set.",
  },
  {
    id: "lstm",
    label: "LSTM",
    tag: "BiLSTM",
    desc: "Bidirectional LSTM sequence model. 67.8% accuracy and 0.64 macro F1 on the same held-out set.",
  },
  {
    id: "bert",
    label: "BERT",
    tag: "Multilingual",
    desc: "Multilingual BERT transformer. 64.1% accuracy and 0.60 macro F1 on the held-out set; heaviest on CPU.",
  },
  {
    id: "rule_based",
    label: "Rule-based",
    tag: "Baseline",
    desc: "Fast keyword-and-emoji baseline. 58.1% accuracy and 0.47 macro F1 on the held-out set; it can miss context and sarcasm.",
  },
];

const SAMPLE_SENTIMENT = { positive: 64, neutral: 23, negative: 13 };
const SAMPLE_IDENTITY = { race: 18, religion: 9, gender: 24, disability: 4 };

const IDENTITY_LABELS = {
  race: "Race",
  religion: "Religion",
  gender: "Gender",
  disability: "Disability",
};

export default function Hero() {
  const [url, setUrl] = useState("");
  const [model, setModel] = useState("tfidf");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const activeModel = MODELS.find((item) => item.id === model);

  const handleAnalyze = async (urlOverride) => {
    const isOverride = typeof urlOverride === "string";
    const candidate = (isOverride ? urlOverride : url).trim();
    if (isOverride) setUrl(candidate);

    const validationError = youtubeUrlError(candidate);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: candidate, model }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.detail || data.message || `Server error (${res.status})`,
        );
      }

      setResult(await res.json());
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not reach the analysis service. Check your connection and try again in a moment."
          : err.message || "Could not analyze this video.",
      );
    } finally {
      setLoading(false);
    }
  };

  const sentiment = result
    ? {
        positive:
          Number(
            result.sentiment?.percentages?.positive ??
              result.positive_percentage,
          ) || 0,
        neutral:
          Number(
            result.sentiment?.percentages?.neutral ?? result.neutral_percentage,
          ) || 0,
        negative:
          Number(
            result.sentiment?.percentages?.negative ??
              result.negative_percentage,
          ) || 0,
      }
    : SAMPLE_SENTIMENT;

  const identityCount = (dimension) => {
    if (!result) return SAMPLE_IDENTITY[dimension];
    const counts = result.identity?.[dimension]?.counts || {};
    return Object.entries(counts)
      .filter(([label]) => label !== "none")
      .reduce((sum, [, count]) => sum + Number(count || 0), 0);
  };

  const bars = [
    {
      label: "Positive",
      value: sentiment.positive,
      color: "bg-emerald-400",
    },
    { label: "Neutral", value: sentiment.neutral, color: "bg-slate-400" },
    { label: "Negative", value: sentiment.negative, color: "bg-rose-400" },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-paper px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-paper-grid bg-[size:44px_44px] opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-10 h-[34rem] w-[34rem] rounded-full opacity-20 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(15,91,78,0.55) 0%, transparent 68%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 bottom-0 h-[28rem] w-[28rem] rounded-full opacity-30 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(233,225,211,0.9) 0%, transparent 70%)",
          }}
        />

        <div className="relative mx-auto max-w-6xl">
          <div className="grid items-center gap-14 lg:grid-cols-[1.03fr_0.97fr]">
            {/* Copy + input */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  YouTube comment intelligence
                </span>
              </div>

              <h1 className="mt-6 max-w-xl font-display text-5xl leading-[0.98] tracking-[-0.025em] text-ink sm:text-6xl lg:text-7xl">
                Understand your audience.
                <br />
                <span className="italic text-accent">Comment by comment.</span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-7 text-ink-muted sm:text-lg">
                Sentiment and identity signals from English and Hinglish
                YouTube comments — in one clear read.
              </p>

              <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-4 shadow-soft sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={url}
                    onChange={(event) => {
                      setUrl(event.target.value);
                      setError(null);
                    }}
                    onKeyDown={(event) =>
                      event.key === "Enter" && handleAnalyze()
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    aria-label="YouTube video URL"
                    className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-paper-deep/50 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 hover:border-ink/20 focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/15"
                  />
                  <button
                    type="button"
                    onClick={() => handleAnalyze()}
                    disabled={loading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Analyzing
                      </>
                    ) : (
                      <>
                        Analyze
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M3 8h10M9 4l4 4-4 4"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleAnalyze(SAMPLE_VIDEO_URL)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent transition hover:border-accent/50 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 12 12"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M2.5 2.2v7.6L10 6 2.5 2.2Z" />
                    </svg>
                    {loading ? "Analyzing sample…" : SAMPLE_VIDEO_LABEL}
                  </button>
                  <p className="text-[11px] text-ink-muted">
                    One click fills the link and runs the selected model.
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {MODELS.map((item) => {
                    const selected = model === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setModel(item.id)}
                        aria-pressed={selected}
                        className={`flex min-h-12 flex-col items-center justify-center rounded-lg border px-2 py-2 text-xs transition ${
                          selected
                            ? "border-ink bg-ink text-white shadow-sm"
                            : "border-ink/10 bg-paper-deep/40 text-ink hover:border-ink/25 hover:bg-white"
                        }`}
                      >
                        <span className="font-semibold">{item.label}</span>
                        <span
                          className={`mt-0.5 text-[10px] font-medium ${
                            selected
                              ? "text-white/75"
                              : item.id === "tfidf"
                                ? "text-accent"
                                : "text-ink-muted"
                          }`}
                        >
                          {item.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={model}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="max-w-sm text-xs leading-5 text-ink-muted"
                    >
                      {activeModel?.desc}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-[11px] text-ink-muted">
                    Free preview ·{" "}
                    <Link
                      to="/login"
                      className="font-semibold text-accent hover:text-accent-dark"
                    >
                      sign in
                    </Link>{" "}
                    to save
                  </p>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      role="alert"
                      className="mt-3 overflow-hidden rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
                <span>
                  <strong className="font-semibold text-ink">4</strong> model
                  families
                </span>
                <span>
                  <strong className="font-semibold text-ink">4</strong> identity
                  dimensions
                </span>
                <span>
                  <strong className="font-semibold text-ink">2</strong> languages
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-ink/10 bg-white/70 p-4 text-xs leading-5 text-ink-muted">
                <p>
                  <strong className="font-semibold text-ink">
                    What identity tags mean:
                  </strong>{" "}
                  they show which group a comment references or targets — not
                  hate speech, intent, or the commenter&apos;s own identity.
                </p>
                <p className="mt-2">
                  <strong className="font-semibold text-ink">Privacy:</strong>{" "}
                  anonymous previews run without an account and aren&apos;t
                  saved. Sign in only if you want videos stored in your private
                  history.
                </p>
              </div>
            </div>

            {/* Analysis preview */}
            <div className="relative hidden lg:block">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2rem] bg-accent/10 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-ink/10 bg-ink p-6 text-white shadow-lift sm:p-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/80">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    {result ? "Analysis complete" : "Sample preview"}
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white/80">
                    {result ? "Live" : "Preview"}
                  </span>
                </div>

                <div className="mt-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-white/80">
                      Comments analyzed
                    </p>
                    <p className="mt-1 font-display text-5xl leading-none text-white">
                      {result ? result.total_comments : 200}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-white/80">
                      Model
                    </p>
                    <p className="mt-1 text-sm text-white/90">
                      {MODEL_NAMES[result?.model_used || model] ||
                        result?.model_used ||
                        model}
                    </p>
                  </div>
                </div>

                <div className="mt-7 space-y-3">
                  {bars.map((bar) => (
                    <div key={bar.label}>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-white/75">{bar.label}</span>
                        <span className="font-mono text-white/90">
                          {bar.value}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${bar.value}%` }}
                          transition={{
                            duration: 1,
                            delay: 0.2,
                            ease: "easeOut",
                          }}
                          className={`h-full rounded-full ${bar.color}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2">
                  {Object.entries(IDENTITY_LABELS).map(([key, label]) => (
                    <div
                      key={key}
                      className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5"
                    >
                      <p className="text-[10px] uppercase tracking-[0.14em] text-white/80">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-medium text-white">
                        {identityCount(key)}{" "}
                        <span className="text-[10px] font-normal text-white/80">
                          tagged
                        </span>
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-white/80">
                  <span>Predictions, not ground truth</span>
                  <span className="font-mono text-white/80">
                    {result ? "saved: no" : "sample data"}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white px-4 py-3 shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="4" y="10" width="16" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Private history
                    </p>
                    <p className="text-xs text-ink-muted">
                      Saved per account when you sign in
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-ink/10 bg-paper px-2.5 py-1 text-[11px] text-ink-muted">
                  Preview not saved
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {result && <Dashboard data={result} />}
    </>
  );
}
