import { useEffect, useState } from "react";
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

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const SENTIMENT_COLORS = {
  positive: "#22a06b",
  neutral: "#94a3b8",
  negative: "#e25b5b",
};

const TOPIC_LABELS = {
  race: "Race-related terms",
  religion: "Religion-related terms",
  ethnicity: "Ethnicity-related terms",
  caste: "Caste-related terms",
  nationality: "Nationality-related terms",
  gender_or_sexuality: "Gender or sexuality terms",
  disability: "Disability-related terms",
  politics_or_policy: "Politics or policy",
  video_or_creator: "Video or creator terms",
  general_or_unclear: "General or unclear",
};

function SentimentSummary({ summary, title }) {
  const chartData = ["positive", "neutral", "negative"].map((sentiment) => ({
    name: sentiment,
    value: summary.sentiment_counts[sentiment] || 0,
  }));

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="border border-gray-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-800">{title} sentiment</h3>
        <p className="text-xs text-gray-500 mt-1">{summary.total_comments} comments</p>
        <ResponsiveContainer width="100%" height={230}>
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3}>
              {chartData.map((item) => <Cell key={item.name} fill={SENTIMENT_COLORS[item.name]} />)}
            </Pie>
            <Tooltip />
            <Legend formatter={(value) => value[0].toUpperCase() + value.slice(1)} iconType="circle" iconSize={8} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="border border-gray-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-800">Comment counts</h3>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={chartData} barSize={42}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ededed" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" radius={[5, 5, 0, 0]}>
              {chartData.map((item) => <Cell key={item.name} fill={SENTIMENT_COLORS[item.name]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function VideoReports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/report`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const detail = await response.json().catch(() => ({}));
          throw new Error(detail.detail || "Could not load collected-video report.");
        }
        return response.json();
      })
      .then(setReport)
      .catch((fetchError) => {
        if (fetchError.name !== "AbortError") setError(fetchError.message);
      });
    return () => controller.abort();
  }, []);

  const [selectedId, setSelectedId] = useState("");
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!report) return <p className="text-sm text-gray-500">Loading collected-video report...</p>;
  if (!report.videos.length) return <p className="text-sm text-gray-500">No collected comments are available yet.</p>;

  const video = report.videos.find((item) => item.video_id === selectedId) || report.videos[0];
  const topics = Object.entries(video.negative_topic_counts);

  return (
    <section className="bg-white border-b border-gray-200 px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap justify-between items-end gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6b7f8d]">Collected comments</p>
            <h2 className="text-2xl font-semibold text-gray-900">Three-video discussion report</h2>
          </div>
          <a className="text-sm text-gray-600 underline" href={video.url} target="_blank" rel="noreferrer">
            Open selected video
          </a>
        </header>

        <div className="border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Exploratory rule-based estimates, not model predictions. Topic tags are keyword matches in negative-scored comments; they can overlap and do not establish intent, hate, or a commenter&apos;s identity.
        </div>

        <div className="grid grid-cols-3 gap-3">
          {["positive", "neutral", "negative"].map((sentiment) => (
            <div key={sentiment} className="border border-gray-200 rounded-lg px-4 py-3">
              <p className="text-2xl font-semibold" style={{ color: SENTIMENT_COLORS[sentiment] }}>
                {report.overall.sentiment_counts[sentiment]}
              </p>
              <p className="text-xs text-gray-500 capitalize">Overall {sentiment}</p>
              <p className="text-xs text-gray-400">{report.overall.sentiment_percentages[sentiment]}%</p>
            </div>
          ))}
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Select a collected video">
          {report.videos.map((item) => (
            <button
              key={item.video_id}
              type="button"
              aria-pressed={video.video_id === item.video_id}
              onClick={() => setSelectedId(item.video_id)}
              className={`px-4 py-2 text-sm border rounded-lg ${
                video.video_id === item.video_id
                  ? "bg-gray-900 text-white border-gray-900"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
              }`}
            >
              {item.label} <span className="opacity-70">({item.total_comments})</span>
            </button>
          ))}
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-semibold text-gray-900">{video.label}</h3>
          <span className="text-xs text-gray-500">{video.total_comments} comments · ID {video.video_id}</span>
        </div>

        <SentimentSummary summary={video} title={video.label} />

        <section className="border border-gray-200 rounded-xl p-5">
          <div className="flex flex-wrap justify-between gap-2 mb-4">
            <h3 className="font-semibold text-gray-900">Topics mentioned in negative-scored comments</h3>
            <p className="text-xs text-gray-500">Keyword matches may overlap; counts are not exclusive.</p>
          </div>
          {!topics.length ? (
            <p className="text-sm text-gray-500">No negative comments matched the current target keywords.</p>
          ) : (
            <div className="space-y-3">
              {topics.map(([topic, count], index) => (
                <details key={topic} className="border-b border-gray-100 pb-3" open={index === 0}>
                  <summary className="cursor-pointer flex justify-between gap-4 text-sm">
                    <span className="text-gray-800">{TOPIC_LABELS[topic] || topic.replaceAll("_", " ")}</span>
                    <span className="text-gray-500">{count}</span>
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {(video.negative_topic_examples[topic] || []).map((example, exampleIndex) => (
                      <li key={`${topic}-${exampleIndex}`} className="bg-gray-50 rounded-md p-3 text-sm text-gray-700 whitespace-pre-wrap break-words">
                        {example}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          )}
        </section>

        <p className="text-xs text-gray-400">{report.note}</p>
      </div>
    </section>
  );
}
