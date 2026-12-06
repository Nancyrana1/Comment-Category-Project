import {
  DIMENSIONS,
  DIMENSION_META,
  IDENTITY_DISPLAY,
  SENTIMENT_COLORS,
} from "../lib/identity";

function DimensionCard({ dimension, data }) {
  const meta = DIMENSION_META[dimension];
  const display = data?.display_labels || IDENTITY_DISPLAY[dimension] || {};
  const entries = Object.entries(data?.counts || {})
    .filter(([label, count]) => label !== "none" && count > 0)
    .sort((a, b) => b[1] - a[1]);
  const max = entries.reduce((highest, [, count]) => Math.max(highest, count), 0);

  return (
    <div className="border border-ink/10 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-ink">{meta.title}</h4>
          <p className="text-xs text-ink-muted/80 mt-0.5">{meta.description}</p>
        </div>
        <span
          className="text-[11px] font-medium px-2 py-0.5 rounded-full"
          style={{ backgroundColor: `${meta.color}14`, color: meta.color }}
        >
          {entries.reduce((sum, [, count]) => sum + count, 0)} tagged
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-ink-muted/80 mt-5">No references detected.</p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {entries.map(([label, count]) => (
            <div key={label}>
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span className="font-medium">{display[label] || label}</span>
                <span className="text-ink-muted/80">
                  {count} · {data.percentages?.[label] ?? 0}%
                </span>
              </div>
              <div className="h-1.5 bg-paper-deep rounded-full mt-1 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${max ? Math.max(4, (count / max) * 100) : 0}%`,
                    backgroundColor: meta.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SentimentByGroup({ identity }) {
  const rows = [];
  for (const dimension of DIMENSIONS) {
    const display = identity?.[dimension]?.display_labels || IDENTITY_DISPLAY[dimension] || {};
    const groups = identity?.[dimension]?.sentiment_by_group || {};
    for (const [label, counts] of Object.entries(groups)) {
      const total = counts.positive + counts.neutral + counts.negative;
      if (total > 0) {
        rows.push({ dimension, label, display: display[label] || label, counts, total });
      }
    }
  }
  rows.sort((a, b) => b.total - a.total);

  return (
    <div className="border border-ink/10 rounded-2xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Sentiment by target group
          </h4>
          <p className="text-xs text-ink-muted/80 mt-0.5">
            Sentiment of comments that mention each group.
          </p>
        </div>
        <span className="text-[11px] text-ink-muted/80">Predictions, not ground truth</span>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted/80 mt-5">No target groups detected.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {rows.map((row) => (
            <div key={`${row.dimension}-${row.label}`} className="text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink font-medium">
                  {row.display}
                  <span className="ml-1.5 text-ink-muted/80 font-normal capitalize">
                    ({row.dimension})
                  </span>
                </span>
                <span className="text-ink-muted/80">{row.total} comments</span>
              </div>
              <div className="flex h-2 rounded-full overflow-hidden bg-paper-deep mt-1">
                <div
                  style={{
                    width: `${(row.counts.positive / row.total) * 100}%`,
                    backgroundColor: SENTIMENT_COLORS.positive,
                  }}
                />
                <div
                  style={{
                    width: `${(row.counts.neutral / row.total) * 100}%`,
                    backgroundColor: SENTIMENT_COLORS.neutral,
                  }}
                />
                <div
                  style={{
                    width: `${(row.counts.negative / row.total) * 100}%`,
                    backgroundColor: SENTIMENT_COLORS.negative,
                  }}
                />
              </div>
              <div className="flex gap-3 text-[11px] text-ink-muted/80 mt-1">
                <span>Positive {row.counts.positive}</span>
                <span>Neutral {row.counts.neutral}</span>
                <span>Negative {row.counts.negative}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function IdentityBreakdown({ identity }) {
  if (!identity) return null;
  return (
    <section className="space-y-5">
      <div className="grid md:grid-cols-2 gap-5">
        {DIMENSIONS.map((dimension) => (
          <DimensionCard
            key={dimension}
            dimension={dimension}
            data={identity[dimension]}
          />
        ))}
      </div>
      <SentimentByGroup identity={identity} />
    </section>
  );
}
