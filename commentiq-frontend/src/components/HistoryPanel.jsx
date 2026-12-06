import { formatDate, MODEL_NAMES } from "../lib/identity";

export default function HistoryPanel({
  analyses,
  activeId,
  loading,
  onSelect,
  onDelete,
}) {
  return (
    <section className="bg-white border border-ink/10 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">My video space</h3>
          <p className="text-xs text-ink-muted/80 mt-0.5">
            Every video you analyze is saved to your account.
          </p>
        </div>
        <span className="text-xs text-ink-muted">{analyses.length} saved</span>
      </div>

      {loading && (
        <p className="px-5 py-6 text-sm text-ink-muted">Loading your videos…</p>
      )}

      {!loading && analyses.length === 0 && (
        <div className="px-5 py-8 text-center">
          <p className="text-sm text-ink-muted">No saved videos yet.</p>
          <p className="text-xs text-ink-muted/80 mt-1">
            Analyze a YouTube link and it will appear here.
          </p>
        </div>
      )}

      {!loading && analyses.length > 0 && (
        <ul className="max-h-80 overflow-y-auto divide-y divide-ink/5">
          {analyses.map((analysis) => {
            const active = analysis.id === activeId;
            return (
              <li key={analysis.id} className="flex items-stretch">
                <button
                  type="button"
                  onClick={() => onSelect(analysis.id)}
                  className={`flex-1 text-left px-5 py-3 transition ${
                    active ? "bg-accent-soft/60" : "hover:bg-paper-deep/50"
                  }`}
                >
                  <p className="text-sm font-medium text-ink truncate">
                    {analysis.video_title || `Video ${analysis.video_id || ""}`}
                  </p>
                  <p className="text-xs text-ink-muted/80 mt-0.5">
                    {analysis.total_comments ?? 0} comments ·{" "}
                    {MODEL_NAMES[analysis.model] || analysis.model || "model"}
                  </p>
                  <p className="text-[11px] text-ink-muted/80 mt-0.5">
                    {formatDate(analysis.created_at)}
                  </p>
                </button>
                <div className="flex items-center gap-1 pr-3">
                  {analysis.video_url && (
                    <a
                      href={analysis.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 text-xs text-ink-muted hover:text-ink"
                      title="Open on YouTube"
                    >
                      ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(analysis.id)}
                    className="px-2 py-1 text-xs text-ink-muted/80 hover:text-red-600"
                    title="Delete saved analysis"
                  >
                    ✕
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
