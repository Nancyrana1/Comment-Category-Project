import { useMemo, useState } from "react";
import {
  DIMENSIONS,
  DIMENSION_META,
  IDENTITY_DISPLAY,
  SENTIMENT_BG,
  SENTIMENTS,
} from "../lib/identity";

function normalise(comment) {
  const sentiment = comment.sentiment || {
    label: comment.label,
    confidence: comment.confidence,
  };
  return {
    ...comment,
    sentiment,
    identity: comment.identity || {},
  };
}

function identityChips(identity) {
  const chips = [];
  for (const dimension of DIMENSIONS) {
    const value = identity?.[dimension];
    if (value && value.label && value.label !== "none") {
      chips.push({
        dimension,
        label: IDENTITY_DISPLAY[dimension]?.[value.label] || value.label,
        method: value.method,
      });
    }
  }
  return chips;
}

export default function CommentExplorer({ comments }) {
  const [query, setQuery] = useState("");
  const [sentiment, setSentiment] = useState("all");
  const [dimension, setDimension] = useState("all");
  const [group, setGroup] = useState("all");
  const filterKey = `${query}|${sentiment}|${dimension}|${group}`;
  const [visibleState, setVisibleState] = useState({ key: filterKey, count: 40 });
  const visible = visibleState.key === filterKey ? visibleState.count : 40;

  const normalised = useMemo(
    () => (Array.isArray(comments) ? comments.map(normalise) : []),
    [comments]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return normalised.filter((comment) => {
      if (needle && !comment.text.toLowerCase().includes(needle)) return false;
      if (sentiment !== "all" && comment.sentiment.label !== sentiment) {
        return false;
      }
      if (dimension !== "all") {
        const value = comment.identity?.[dimension];
        if (!value || value.label === "none" || !value.label) return false;
        if (group !== "all" && value.label !== group) return false;
      }
      return true;
    });
  }, [normalised, query, sentiment, dimension, group]);

  const groups = dimension === "all" ? [] : Object.keys(IDENTITY_DISPLAY[dimension] || {});
  const shown = Math.min(visible, filtered.length);
  const isFiltered = filtered.length !== normalised.length;

  return (
    <section className="bg-white border border-ink/10 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-ink/10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Comment explorer</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              {isFiltered
                ? `Showing ${shown} of ${filtered.length} matching comments (${normalised.length} total)`
                : `Showing ${shown} of ${normalised.length} comments`}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span>Sentiment</span>
            <div className="flex rounded-lg border border-ink/10 overflow-hidden">
              {["all", ...SENTIMENTS].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSentiment(value)}
                  className={`px-2.5 py-1 capitalize transition ${
                    sentiment === value
                      ? "bg-ink text-white"
                      : "bg-white text-ink-muted hover:bg-paper-deep/50"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-2 mt-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search comments…"
            className="px-3 py-2 text-sm border border-ink/10 rounded-lg outline-none focus:border-accent placeholder:text-ink-muted/70"
          />
          <select
            value={dimension}
            onChange={(event) => {
              setDimension(event.target.value);
              setGroup("all");
            }}
            className="px-3 py-2 text-sm border border-ink/10 rounded-lg bg-white text-ink-muted"
          >
            <option value="all">All identity dimensions</option>
            {DIMENSIONS.map((value) => (
              <option key={value} value={value}>
                {DIMENSION_META[value].title}
              </option>
            ))}
          </select>
          <select
            value={group}
            onChange={(event) => setGroup(event.target.value)}
            disabled={dimension === "all"}
            className="px-3 py-2 text-sm border border-ink/10 rounded-lg bg-white text-ink-muted disabled:opacity-50"
          >
            <option value="all">Any group</option>
            {groups
              .filter((value) => value !== "none")
              .map((value) => (
                <option key={value} value={value}>
                  {IDENTITY_DISPLAY[dimension][value]}
                </option>
              ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="px-5 py-8 text-sm text-ink-muted">
          No comments match these filters.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-ink/5 max-h-[32rem] overflow-y-auto">
            {filtered.slice(0, visible).map((comment, index) => {
              const confidence = comment.sentiment.confidence;
              const chips = identityChips(comment.identity);
              const identityMethod = DIMENSIONS.map(
                (name) => comment.identity?.[name]?.method,
              ).find(Boolean);
              return (
                <li key={`${index}-${comment.text.slice(0, 24)}`} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="text-sm text-ink break-words flex-1 min-w-[16rem]">
                      {comment.text}
                    </p>
                    <span
                      className={`shrink-0 text-[11px] font-medium capitalize px-2 py-0.5 rounded-full border ${
                        SENTIMENT_BG[comment.sentiment.label] ||
                        "bg-gray-50 text-ink-muted border-ink/10"
                      }`}
                    >
                      {comment.sentiment.label}
                      {confidence != null &&
                        ` · ${Math.round(Number(confidence) * 100)}%`}
                    </span>
                  </div>

                  {(chips.length > 0 || comment.negative_topics?.length > 0) && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {chips.map((chip) => (
                        <span
                          key={chip.dimension}
                          className="text-[11px] px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200"
                        >
                          {DIMENSION_META[chip.dimension].title}: {chip.label}
                        </span>
                      ))}
                      {comment.negative_topics?.length > 0 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          Topics:{" "}
                          {comment.negative_topics
                            .map((topic) => topic.replaceAll("_", " "))
                            .join(", ")}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-ink-muted mt-2">
                    {comment.author ? `${comment.author} · ` : ""}
                    {comment.likes != null ? `${comment.likes} likes` : "No likes data"}
                    {identityMethod && ` · identity via ${identityMethod}`}
                  </p>
                </li>
              );
            })}
          </ul>
          {visible < filtered.length && (
            <div className="px-5 py-3 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleState({ key: filterKey, count: visible + 40 })
                }
                className="text-sm text-ink-muted hover:text-ink underline"
              >
                Show 40 more ({filtered.length - shown} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
