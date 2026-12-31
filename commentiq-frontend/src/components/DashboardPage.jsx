import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth, useUser } from "@clerk/clerk-react";
import { Link, useNavigate } from "react-router-dom";

import CommentExplorer from "./CommentExplorer";
import HistoryPanel from "./HistoryPanel";
import IdentityBreakdown from "./IdentityBreakdown";
import VideoResultHeader from "./VideoResultHeader";
import { apiFetch } from "../lib/api";
import {
  MODEL_NAMES,
  SENTIMENT_COLORS,
  formatPercent,
} from "../lib/identity";
import {
  SAMPLE_VIDEO_LABEL,
  SAMPLE_VIDEO_URL,
  youtubeUrlError,
} from "../lib/youtube";

const MODEL_OPTIONS = [
  {
    id: "tfidf",
    label: "TF-IDF",
    sub: "Recommended · logistic regression",
  },
  { id: "lstm", label: "LSTM", sub: "BiLSTM" },
  { id: "bert", label: "BERT", sub: "Multilingual" },
  {
    id: "rule_based",
    label: "Rule-based",
    sub: "Baseline · lexicon + keywords",
  },
];

const PIE_COLORS = {
  Positive: SENTIMENT_COLORS.positive,
  Neutral: SENTIMENT_COLORS.neutral,
  Negative: SENTIMENT_COLORS.negative,
};

export default function DashboardPage() {
  const { getToken } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();
  const navigate = useNavigate();

  const [url, setUrl] = useState("");
  const [model, setModel] = useState("tfidf");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const [analyses, setAnalyses] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [activeAnalysisId, setActiveAnalysisId] = useState(null);
  const [availability, setAvailability] = useState(null);

  const credentials = useCallback(async () => {
    const token = await getToken().catch(() => null);
    return {
      token,
      userId: user?.id,
      email: user?.primaryEmailAddress?.emailAddress,
    };
  }, [getToken, user]);

  const loadHistory = useCallback(async () => {
    if (!isSignedIn) return;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await apiFetch("/analyses", await credentials());
      setAnalyses(data.analyses || []);
    } catch (fetchError) {
      setHistoryError(fetchError.message || "Could not load your saved videos.");
    } finally {
      setHistoryLoading(false);
    }
  }, [credentials, isSignedIn]);

  useEffect(() => {
    if (!isSignedIn) return undefined;
    let active = true;

    const run = async () => {
      try {
        const data = await apiFetch("/analyses", await credentials());
        if (active) setAnalyses(data.analyses || []);
      } catch (fetchError) {
        if (active) {
          setHistoryError(fetchError.message || "Could not load your saved videos.");
        }
      } finally {
        if (active) setHistoryLoading(false);
      }
    };

    run();
    apiFetch("/models")
      .then((data) => {
        if (active) setAvailability(data);
      })
      .catch(() => {
        if (active) setAvailability(null);
      });

    return () => {
      active = false;
    };
  }, [isSignedIn, credentials]);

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
    setActiveAnalysisId(null);
    setLoading(true);
    try {
      const data = await apiFetch("/analyze", {
        method: "POST",
        body: { url: candidate, model },
        ...(await credentials()),
      });
      setResult(data);
      setActiveAnalysisId(data.analysis_id || null);
      loadHistory();
    } catch (analyzeError) {
      setError(
        analyzeError.status === 401
          ? "Your session expired. Please sign in again."
          : analyzeError.message || "Could not analyze this video."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (analysisId) => {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch(
        `/analyses/${analysisId}`,
        await credentials()
      );
      setResult(data);
      setActiveAnalysisId(analysisId);
      setUrl(data.video_url || "");
      setModel(data.model_used || "tfidf");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (selectError) {
      setError(selectError.message || "Could not load that saved analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (analysisId) => {
    if (!window.confirm("Delete this saved analysis from your space?")) return;
    try {
      await apiFetch(`/analyses/${analysisId}`, {
        method: "DELETE",
        ...(await credentials()),
      });
      setAnalyses((items) => items.filter((item) => item.id !== analysisId));
      if (activeAnalysisId === analysisId) {
        setResult(null);
        setActiveAnalysisId(null);
      }
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete that analysis.");
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-ink/10 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-paper px-6">
        <div className="max-w-md rounded-2xl border border-ink/10 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
            <svg
              width="18"
              height="18"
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
          </div>
          <h1 className="mt-4 font-display text-3xl tracking-[-0.02em] text-ink">
            Your comment space is private
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Sign in to analyze YouTube comments, see race, religion, gender,
            disability and sentiment breakdowns, and keep every video in your
            personal history.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
          >
            Sign in to continue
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
          </Link>
          <p className="mt-3 text-xs text-ink-muted">
            First time here? You can create an account from the same page.
          </p>
        </div>
      </div>
    );
  }

  const sentimentPercentages = result
    ? result.sentiment?.percentages || {
        positive: result.positive_percentage,
        neutral: result.neutral_percentage,
        negative: result.negative_percentage,
      }
    : null;

  const chartData = sentimentPercentages
    ? [
        { name: "Positive", value: Number(sentimentPercentages.positive) || 0 },
        { name: "Neutral", value: Number(sentimentPercentages.neutral) || 0 },
        { name: "Negative", value: Number(sentimentPercentages.negative) || 0 },
      ]
    : [];

  const identityModelLabel =
    result?.identity_model_used === "keyword_fallback"
      ? "Keyword fallback"
      : result?.identity_model_used === "keyword"
        ? "Keyword"
        : MODEL_NAMES[result?.identity_model_used] || result?.identity_model_used;

  return (
    <div className="min-h-screen bg-paper">
      <div className="border-b border-ink/10 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Workspace
            </p>
            <h1 className="mt-1 font-display text-3xl tracking-[-0.02em] text-ink">
              Your video space
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              Signed in as {user.primaryEmailAddress?.emailAddress}
            </p>
          </div>
          <button
            onClick={() => navigate("/")}
            className="rounded-full border border-ink/10 px-4 py-2 text-sm text-ink-muted transition hover:border-ink/25 hover:text-ink"
          >
            ← Back to home
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white border border-ink/10 rounded-2xl p-6 sm:p-8"
          >
            <h2 className="text-base font-semibold text-ink mb-1">
              Analyze a video
            </h2>
            <p className="text-sm text-ink-muted mb-6">
              Paste a YouTube link to classify sentiment and the race, religion,
              gender and disability groups referenced in its comments.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError(null);
                }}
                onKeyDown={(event) => event.key === "Enter" && handleAnalyze()}
                placeholder="https://www.youtube.com/watch?v=..."
                aria-label="YouTube video URL"
                className="flex-1 px-4 py-3 text-sm border border-ink/10 rounded-xl outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition bg-paper-deep/40 focus:bg-white placeholder:text-ink-muted/70"
              />
              <button
                type="button"
                onClick={() => handleAnalyze()}
                disabled={loading}
                className="px-6 py-3 bg-ink hover:bg-ink-soft disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl transition shrink-0"
              >
                {loading ? "Analyzing…" : "Analyze →"}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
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
                A Hinglish video review with public comments — one click runs the
                selected model.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {MODEL_OPTIONS.map((option) => {
                const sentimentReady =
                  !availability || availability.sentiment?.[option.id] !== false;
                const identityReady =
                  !availability || availability.identity?.[option.id] === true;
                const sub = !sentimentReady
                  ? "Not trained"
                  : option.id !== "rule_based" && !identityReady
                    ? "identity: keyword"
                    : option.sub;
                return (
                  <button
                    key={option.id}
                    onClick={() => setModel(option.id)}
                    disabled={!sentimentReady}
                    aria-pressed={model === option.id}
                    className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm border transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                      model === option.id
                        ? "bg-ink text-white border-ink shadow-sm"
                        : "bg-white text-ink-muted border-ink/10 hover:border-ink/30"
                    }`}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span
                      className={`ml-1.5 text-xs ${
                        model === option.id ? "text-white/80" : "text-ink-muted"
                      }`}
                    >
                      {sub}
                    </span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>

          {loading && (
            <div className="bg-white border border-ink/10 rounded-2xl p-10 flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-2 border-ink/10 border-t-accent rounded-full animate-spin" />
              <p className="text-sm text-ink-muted">
                Fetching comments and running sentiment + identity models…
              </p>
            </div>
          )}

          <AnimatePresence>
            {result && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="space-y-5"
              >
                <div className="bg-white border border-ink/10 rounded-2xl p-5 sm:p-6">
                  <VideoResultHeader
                    data={result}
                    badge={
                      <span className="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-1 text-accent">
                        Sentiment:{" "}
                        {MODEL_NAMES[result.model_used] || result.model_used}
                        {identityModelLabel
                          ? ` · Identity: ${identityModelLabel}`
                          : ""}
                      </span>
                    }
                    action={
                      result.saved ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          Saved to your space
                        </span>
                      ) : null
                    }
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Positive", value: sentimentPercentages.positive, className: "text-emerald-700 bg-emerald-50 border-emerald-100" },
                    { label: "Neutral", value: sentimentPercentages.neutral, className: "text-slate-700 bg-slate-50 border-slate-100" },
                    { label: "Negative", value: sentimentPercentages.negative, className: "text-red-700 bg-red-50 border-red-100" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`${item.className} border rounded-2xl px-4 py-5 text-center`}
                    >
                      <p className="text-3xl font-bold">
                        {formatPercent(item.value)}
                      </p>
                      <p className="text-xs text-ink-muted mt-1">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-ink/10 rounded-2xl p-6">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      Sentiment distribution
                    </p>
                    <span className="text-xs text-ink-muted">
                      Shares of {result.total_comments ?? 0} analyzed comments
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={chartData} barSize={56}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e7e2d8"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: "#5B6472" }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 12, fill: "#5B6472" }}
                        unit="%"
                      />
                      <Tooltip
                        formatter={(value) => `${Number(value).toFixed(1)}%`}
                      />
                      <Bar
                        dataKey="value"
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
                  <strong>Predictions, not ground truth.</strong> Sentiment
                  labels are model estimates. Identity categories show which
                  group a comment references or targets; they do not establish
                  hate, intent, or a commenter&apos;s identity. Hinglish
                  identity tags use a keyword fallback.
                </div>

                <IdentityBreakdown identity={result.identity} />

                <CommentExplorer comments={result.comments} />
              </motion.div>
            )}
          </AnimatePresence>

          {!result && !loading && (
            <div className="border-2 border-dashed border-ink/10 rounded-2xl p-12 text-center">
              <p className="text-ink-muted text-sm">
                Paste a YouTube URL above, or try the Hinglish sample video, to
                see sentiment and identity results.
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <HistoryPanel
            analyses={analyses}
            activeId={activeAnalysisId}
            loading={historyLoading}
            onSelect={handleSelect}
            onDelete={handleDelete}
          />
          {historyError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              {historyError}
            </p>
          )}
          <div className="bg-white border border-ink/10 rounded-2xl p-5 text-xs text-ink-muted space-y-2">
            <p className="text-sm font-semibold text-ink">How it works</p>
            <p>
              Sentiment uses the selected model. Identity uses the same model
              family when trained, otherwise a bilingual keyword fallback.
            </p>
            <p>
              Each analysis is stored in your SQLite-backed personal space with
              its YouTube link, model, timestamp and full prediction payload.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
