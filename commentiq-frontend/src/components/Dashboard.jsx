import { Link } from "react-router-dom";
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

import CommentExplorer from "./CommentExplorer";
import IdentityBreakdown from "./IdentityBreakdown";
import VideoResultHeader from "./VideoResultHeader";
import { MODEL_NAMES } from "../lib/identity";

const COLORS = {
  Positive: "#22a06b",
  Neutral: "#94a3b8",
  Negative: "#e25b5b",
};

export default function Dashboard({ data }) {
  const percentages = data.sentiment?.percentages || {
    positive: data.positive_percentage,
    neutral: data.neutral_percentage,
    negative: data.negative_percentage,
  };
  const chartData = [
    { name: "Positive", value: Number(percentages.positive) || 0 },
    { name: "Neutral", value: Number(percentages.neutral) || 0 },
    { name: "Negative", value: Number(percentages.negative) || 0 },
  ];
  const comments = Array.isArray(data.comments) ? data.comments : [];
  const identityModelLabel =
    data.identity_model_used === "keyword_fallback"
      ? "Keyword fallback"
      : MODEL_NAMES[data.identity_model_used] || data.identity_model_used;
  const sentimentModelLabel =
    MODEL_NAMES[data.model_used] || data.model_used || "TF-IDF";

  return (
    <section
      className="bg-paper px-5 py-16 sm:px-8"
      aria-label="Sentiment analysis results"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
          <VideoResultHeader
            data={data}
            badge={
              <span className="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-1 text-accent">
                Sentiment: {sentimentModelLabel}
                {identityModelLabel ? ` · Identity: ${identityModelLabel}` : ""}
              </span>
            }
            action={
              data.video_url ? (
                <a
                  href={data.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:text-accent-dark"
                >
                  Open on YouTube ↗
                </a>
              ) : null
            }
          />
        </div>

        {data.saved === false && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This is a free preview and isn&apos;t saved.{" "}
            <Link
              to="/login"
              className="font-semibold underline decoration-amber-700/40 underline-offset-2"
            >
              Sign in
            </Link>{" "}
            to analyze videos into your private history.
          </p>
        )}

        <div className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">
              Sentiment distribution
            </h3>
            <span className="text-xs text-ink-muted">
              Shares of {data.total_comments ?? comments.length} analyzed
              comments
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
              <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={COLORS[entry.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
          <strong>Predictions, not ground truth.</strong> Sentiment labels are
          model estimates. Identity tags show which group a comment references
          or targets — not hate speech, intent, or the commenter&apos;s own
          identity. Hinglish identity tags use a keyword fallback.
        </div>

        {data.identity && <IdentityBreakdown identity={data.identity} />}

        {comments.length > 0 && <CommentExplorer comments={comments} />}
      </div>
    </section>
  );
}
