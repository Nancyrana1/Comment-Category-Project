import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import IdentityBreakdown from "./IdentityBreakdown";
import { MODEL_NAMES } from "../lib/identity";

const COLORS = {
  Positive: "#4ade80",
  Neutral: "#94a3b8",
  Negative: "#f87171",
};

export default function Dashboard({ data }) {
  const chartData = [
    { name: "Positive", value: Number(data.positive_percentage) || 0 },
    { name: "Neutral", value: Number(data.neutral_percentage) || 0 },
    { name: "Negative", value: Number(data.negative_percentage) || 0 },
  ];
  const comments = Array.isArray(data.comments) ? data.comments : [];

  return (
    <section className="px-6 md:px-12 py-16 bg-white" aria-label="Sentiment analysis results">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-ink-muted">{data.total_comments} comments analyzed</p>
            <h2 className="text-3xl font-semibold text-ink">Sentiment and identity results</h2>
          </div>
          <p className="text-sm text-ink-muted">
            Model: {MODEL_NAMES[data.model_used] || data.model_used}
          </p>
        </div>

        {data.saved === false && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            This preview is not saved. Sign in on the dashboard to keep videos in
            your personal space.
          </p>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          <div className="border border-ink/10 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-ink">Sentiment split</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>
                  {chartData.map((entry) => <Cell key={entry.name} fill={COLORS[entry.name]} />)}
                </Pie>
                <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
                <Legend iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="border border-ink/10 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-ink">Distribution</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} barSize={42}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
                <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                  {chartData.map((entry) => <Cell key={entry.name} fill={COLORS[entry.name]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {comments.length > 0 && (
          <div className="border border-ink/10 rounded-xl overflow-hidden">
            <h3 className="px-5 py-4 text-sm font-semibold text-ink border-b border-ink/10">
              Classified comments
            </h3>
            <ul className="max-h-96 overflow-y-auto divide-y divide-ink/5">
              {comments.slice(0, 50).map((comment, index) => (
                <li key={`${index}-${comment.text}`} className="px-5 py-3 flex items-start justify-between gap-4">
                  <span className="text-sm text-ink break-words">{comment.text}</span>
                  <div className="shrink-0 text-right text-xs capitalize text-ink-muted">
                    <span>{comment.sentiment?.label || comment.label}</span>
                    <span className="block normal-case text-ink-muted/80">
                      {(comment.sentiment?.confidence ?? comment.confidence) == null
                        ? "Rule-based estimate"
                        : `${Math.round(Number(comment.sentiment?.confidence ?? comment.confidence) * 100)}% model confidence`}
                    </span>
                    {comment.negative_topics?.length > 0 && (
                      <span className="block normal-case text-amber-700">
                        Topics: {comment.negative_topics.join(", ").replaceAll("_", " ")}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {data.identity && <IdentityBreakdown identity={data.identity} />}
      </div>
    </section>
  );
}