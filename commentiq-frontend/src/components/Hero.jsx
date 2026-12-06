import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

import Dashboard from "./Dashboard";
import { MODEL_NAMES } from "../lib/identity";

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const MODELS = [
  {
    id: "rule_based",
    label: "Rule-based",
    desc: "A fast keyword-and-emoji baseline. Useful for a quick read, but it can miss context.",
  },
  {
    id: "tfidf",
    label: "TF-IDF",
    desc: "Trained TF-IDF + logistic regression for Hinglish sentiment and English identity references.",
  },
  {
    id: "lstm",
    label: "LSTM",
    desc: "A bidirectional LSTM that reads comments in sequence for sentiment and identity signals.",
  },
  {
    id: "bert",
    label: "BERT",
    desc: "Multilingual BERT for sentiment and identity references. Heavy on CPU, best with more memory.",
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
  const [model, setModel] = useState("rule_based");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const activeModel = MODELS.find((item) => item.id === model);

  const handleAnalyze = async () => {
    if (!url.trim()) return setError("Please enter a YouTube URL.");
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), model }),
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
          ? `Could not connect to the API at ${API_BASE}. Start the backend from the backend folder with ".\\venv\\Scripts\\python.exe -m uvicorn main:app --reload".`
          : err.message || "Could not reach the backend.",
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
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 shadow-sm backdrop-blur"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  YouTube comment intelligence
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.05 }}
                className="mt-6 max-w-xl font-display text-5xl leading-[0.98] tracking-[-0.025em] text-ink sm:text-6xl lg:text-7xl"
              >
                Understand your audience.
                <br />
                <span className="italic text-accent">Comment by comment.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className="mt-6 max-w-lg text-base leading-7 text-ink-muted sm:text-lg"
              >
                Sentiment and identity signals from English and Hinglish
                YouTube comments — in one clear read.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.18 }}
                className="mt-8 rounded-2xl border border-ink/10 bg-white p-4 shadow-soft sm:p-5"
              >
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
                    placeholder="Paste a YouTube URL…"
                    className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-paper-deep/50 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/60 hover:border-ink/20 focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/15"
                  />
                  <motion.button
                    whileHover={{ scale: loading ? 1 : 1.02 }}
                    whileTap={{ scale: loading ? 1 : 0.98 }}
                    onClick={handleAnalyze}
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
                  </motion.button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {MODELS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setModel(item.id)}
                      aria-pressed={model === item.id}
                      className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-medium transition ${
                        model === item.id
                          ? "border-ink bg-ink text-white shadow-sm"
                          : "border-transparent text-ink-muted hover:border-ink/10 hover:bg-ink/[0.03] hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={model}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="max-w-sm text-xs leading-5 text-ink-muted/80"
                    >
                      {activeModel?.desc}
                    </motion.p>
                  </AnimatePresence>
                  <p className="text-[11px] text-ink-muted/70">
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
                      className="mt-3 overflow-hidden rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.35 }}
                className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted"
              >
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
              </motion.div>
            </div>

            {/* Analysis preview */}
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative hidden lg:block"
            >
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2rem] bg-accent/10 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-ink/10 bg-ink p-6 text-white shadow-lift sm:p-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/55">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    {result ? "Analysis complete" : "Sample preview"}
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white/40">
                    {result ? "Live" : "Preview"}
                  </span>
                </div>

                <div className="mt-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">
                      Comments analyzed
                    </p>
                    <p className="mt-1 font-display text-5xl leading-none text-white">
                      {result ? result.total_comments : 200}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">
                      Model
                    </p>
                    <p className="mt-1 text-sm text-white/80">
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
                        <span className="text-white/50">{bar.label}</span>
                        <span className="font-mono text-white/70">
                          {bar.value}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${bar.value}%` }}
                          transition={{
                            duration: 1,
                            delay: 0.45,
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
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
                    >
                      <p className="text-[10px] uppercase tracking-[0.14em] text-white/40">
                        {label}
                      </p>
                      <p className="mt-1 text-sm font-medium text-white/85">
                        {identityCount(key)}{" "}
                        <span className="text-[10px] font-normal text-white/40">
                          tagged
                        </span>
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-white/40">
                  <span>Predictions, not ground truth</span>
                  <span className="font-mono">
                    {result ? "saved: no" : "sample data"}
                  </span>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-5 rounded-2xl border border-ink/10 bg-white px-4 py-3 shadow-soft">
                <p className="text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                  Private history
                </p>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  Saved per account
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {result && <Dashboard data={result} />}
    </>
  );
}
