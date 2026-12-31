import {
  IDENTITY_DATASET,
  IDENTITY_DIMENSIONS,
  IDENTITY_METRICS,
  SENTIMENT_DATASET,
  SENTIMENT_METRICS,
  formatAccuracy,
  formatScore,
} from "../lib/modelMetrics";

const CARDS = [
  {
    id: "tfidf",
    name: "TF-IDF",
    subtitle: "Logistic regression",
    mark: "TF",
    status: "Recommended · default",
    description:
      "Learns word and phrase patterns from labeled Hinglish comments and English identity annotations. Fast, lightweight and the strongest overall baseline on the held-out split.",
    accent: "bg-emerald-100 text-emerald-800",
    featured: true,
  },
  {
    id: "lstm",
    name: "LSTM",
    subtitle: "Bidirectional sequence model",
    mark: "L",
    status: "Trained",
    description:
      "Reads comments in order to learn patterns across neighbouring words. Trained on the same Hinglish sentiment data and a 60,000-row identity sample.",
    accent: "bg-violet-100 text-violet-800",
  },
  {
    id: "bert",
    name: "BERT",
    subtitle: "Multilingual transformer",
    mark: "B",
    status: "Trained",
    description:
      "A multilingual transformer that captures richer context. The heaviest option on CPU; identity uses a frozen-encoder head with a capped training run.",
    accent: "bg-sky-100 text-sky-800",
  },
  {
    id: "rule_based",
    name: "Rule-based",
    subtitle: "Keyword + emoji baseline",
    mark: "R",
    status: "Baseline",
    description:
      "Bilingual keywords, emoji and negation for sentiment, plus a keyword fallback for Hinglish identity. Instant and dependency-free, but misses context and sarcasm.",
    accent: "bg-slate-100 text-slate-700",
  },
];

const SENTIMENT_BY_ID = Object.fromEntries(
  SENTIMENT_METRICS.map((model) => [model.id, model]),
);
const IDENTITY_BY_ID = Object.fromEntries(
  IDENTITY_METRICS.map((model) => [model.id, model]),
);

export default function Models() {
  return (
    <section
      id="models"
      className="relative overflow-hidden bg-paper px-5 py-20 sm:px-8 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-96 w-96 rounded-full opacity-50 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, rgba(15,91,78,0.14) 0%, transparent 68%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl">
        <header className="mb-10 flex flex-col gap-5 md:mb-12 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Four ways to read the conversation
            </p>
            <h2 className="max-w-2xl font-display text-4xl leading-tight tracking-[-0.02em] text-ink sm:text-5xl">
              Pick the lens.
              <br />
              <span className="italic text-accent">Keep the context.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-ink-muted">
            Compare a quick baseline with trained TF-IDF, LSTM and BERT models.
            Every score below is measured on a held-out test split the model
            never saw during training.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((card) => {
            const sentiment = SENTIMENT_BY_ID[card.id];
            const identity = IDENTITY_BY_ID[card.id];
            const identityF1 = identity?.macroAvg?.f1;
            return (
              <article
                key={card.id}
                className={`group relative flex min-h-[360px] flex-col overflow-hidden rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7 ${
                  card.featured
                    ? "border-ink bg-ink text-white shadow-lg shadow-ink/10"
                    : "border-ink/10 bg-white text-ink shadow-sm"
                }`}
              >
                {card.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-20 blur-2xl"
                    style={{
                      background:
                        "radial-gradient(circle, #8FD8CD 0%, transparent 70%)",
                    }}
                  />
                )}

                <div className="relative">
                  <div className="mb-6 flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold ${
                        card.featured
                          ? "bg-white/10 text-white"
                          : "bg-paper-deep text-ink"
                      }`}
                      aria-hidden="true"
                    >
                      {card.mark}
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        card.featured ? "bg-white/10 text-white" : card.accent
                      }`}
                    >
                      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle" />
                      {card.status}
                    </span>
                  </div>

                  <h3 className="text-2xl font-semibold tracking-tight">
                    {card.name}
                  </h3>
                  <p
                    className={`mt-1 text-xs ${
                      card.featured ? "text-white/70" : "text-ink-muted"
                    }`}
                  >
                    {card.subtitle}
                  </p>
                  <p
                    className={`mt-4 text-sm leading-6 ${
                      card.featured ? "text-white/80" : "text-ink-muted"
                    }`}
                  >
                    {card.description}
                  </p>
                </div>

                <div
                  className={`relative mt-auto border-t pt-5 ${
                    card.featured ? "border-white/10" : "border-ink/10"
                  }`}
                >
                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dt
                        className={`text-[11px] font-medium uppercase tracking-[0.12em] ${
                          card.featured ? "text-white/65" : "text-ink-muted"
                        }`}
                      >
                        Sentiment macro F1
                      </dt>
                      <dd
                        className={`mt-0.5 font-mono text-base font-semibold ${
                          card.featured ? "text-white" : "text-ink"
                        }`}
                      >
                        {formatScore(sentiment.macro.f1)}
                      </dd>
                    </div>
                    <div>
                      <dt
                        className={`text-[11px] font-medium uppercase tracking-[0.12em] ${
                          card.featured ? "text-white/65" : "text-ink-muted"
                        }`}
                      >
                        Identity macro F1
                      </dt>
                      <dd
                        className={`mt-0.5 font-mono text-base font-semibold ${
                          card.featured ? "text-white" : "text-ink"
                        }`}
                      >
                        {identityF1 != null ? formatScore(identityF1) : "—"}
                      </dd>
                    </div>
                  </dl>
                  <p
                    className={`mt-2 text-[11px] leading-4 ${
                      card.featured ? "text-white/65" : "text-ink-muted"
                    }`}
                  >
                    {identityF1 != null
                      ? "Identity: macro F1 across all four dimensions."
                      : "Identity: bilingual keyword fallback, not scored."}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sentiment evaluation table */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <div className="flex flex-col gap-3 border-b border-ink/10 px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Sentiment — held-out results
              </h3>
              <p className="mt-1 text-xs leading-5 text-ink-muted">
                Hinglish dataset: {SENTIMENT_DATASET.total.toLocaleString()}{" "}
                labeled comments from {SENTIMENT_DATASET.videos} videos. Grouped
                split by video: {SENTIMENT_DATASET.train.toLocaleString()} train
                / {SENTIMENT_DATASET.test} test comments from{" "}
                {SENTIMENT_DATASET.testVideos} unseen videos.
              </p>
            </div>
            <p className="shrink-0 text-[11px] text-ink-muted">
              Accuracy on 320 test comments
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-5 py-3 font-medium sm:px-6">Model</th>
                  <th className="px-3 py-3 text-right font-medium">Accuracy</th>
                  <th className="px-3 py-3 text-right font-medium">
                    Macro precision
                  </th>
                  <th className="px-3 py-3 text-right font-medium">
                    Macro recall
                  </th>
                  <th className="px-3 py-3 text-right font-medium">
                    Macro F1
                  </th>
                  <th className="px-5 py-3 text-right font-medium sm:px-6">
                    Weighted F1
                  </th>
                </tr>
              </thead>
              <tbody>
                {SENTIMENT_METRICS.map((model) => (
                  <tr
                    key={model.id}
                    className={`border-b border-ink/5 last:border-0 ${
                      model.id === "tfidf" ? "bg-accent-soft/60" : ""
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-ink sm:px-6">
                      {model.name}
                      {model.id === "tfidf" && (
                        <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          Default
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-ink">
                      {(model.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-ink-muted">
                      {formatScore(model.macro.precision)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-ink-muted">
                      {formatScore(model.macro.recall)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-ink">
                      {formatScore(model.macro.f1)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-ink-muted sm:px-6">
                      {formatScore(model.weightedF1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-ink/10 px-5 py-3 text-xs leading-5 text-ink-muted sm:px-6">
            <strong className="font-semibold text-ink">
              Positive-class F1 is 0.81 for TF-IDF
            </strong>{" "}
            (0.76 for LSTM, 0.78 for BERT, 0.62 for rule-based). The negative
            class is hardest across every model, which is why exact agreement
            on any single video is not guaranteed.
          </p>
        </div>

        {/* Identity evaluation table */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <div className="border-b border-ink/10 px-5 py-4 sm:px-6">
            <h3 className="text-base font-semibold text-ink">
              Identity — held-out results
            </h3>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-ink-muted">
              English identity dataset:{" "}
              {IDENTITY_DATASET.total.toLocaleString()} annotated comments
              across race, religion, gender and disability (
              {IDENTITY_DATASET.train.toLocaleString()} train /{" "}
              {IDENTITY_DATASET.validation.toLocaleString()} validation /{" "}
              {IDENTITY_DATASET.test.toLocaleString()} test). Each dimension is
              an independent multi-class label; macro F1 averages every class,
              including the dominant <code className="font-mono">none</code>{" "}
              class.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-5 py-3 font-medium sm:px-6">Model</th>
                  {IDENTITY_DIMENSIONS.map((dim) => (
                    <th
                      key={dim.id}
                      className="px-3 py-3 text-right font-medium"
                    >
                      {dim.label}
                      <br />
                      <span className="normal-case tracking-normal">
                        acc / macro F1
                      </span>
                    </th>
                  ))}
                  <th className="px-5 py-3 text-right font-medium sm:px-6">
                    Avg macro F1
                  </th>
                </tr>
              </thead>
              <tbody>
                {IDENTITY_METRICS.map((model) => (
                  <tr
                    key={model.id}
                    className={`border-b border-ink/5 last:border-0 ${
                      model.id === "tfidf" ? "bg-accent-soft/60" : ""
                    }`}
                  >
                    <td className="px-5 py-3 sm:px-6">
                      <span className="font-medium text-ink">
                        {model.name}
                      </span>
                      <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                        {model.dimensions
                          ? `${model.trainingRows} train / ${model.testRows} test`
                          : model.trainingRows}
                      </p>
                    </td>
                    {IDENTITY_DIMENSIONS.map((dim) => {
                      const cell = model.dimensions?.[dim.id];
                      return (
                        <td
                          key={dim.id}
                          className="px-3 py-3 text-right font-mono text-xs text-ink"
                        >
                          {cell ? (
                            <>
                              {formatAccuracy(cell.accuracy)}
                              <span className="text-ink-muted">
                                {" "}
                                / {formatScore(cell.f1)}
                              </span>
                            </>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-5 py-3 text-right font-mono font-semibold text-ink sm:px-6">
                      {model.macroAvg
                        ? formatScore(model.macroAvg.f1)
                        : "Not scored"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-1.5 border-t border-ink/10 px-5 py-4 text-xs leading-5 text-ink-muted sm:px-6">
            {IDENTITY_METRICS.filter((model) => model.note).map((model) => (
              <li key={model.id}>
                <strong className="font-semibold text-ink">
                  {model.name}:
                </strong>{" "}
                {model.note}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white/80 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-xs leading-6 text-ink-muted">
            Scores are mean held-out results for each model family and are not a
            guarantee for every channel, topic or language. Identity and
            sentiment are trained separately: the selected model family is used
            for both where a trained identity head exists, otherwise identity
            falls back to bilingual keywords.
          </p>
          <a
            className="shrink-0 text-xs font-semibold text-accent underline decoration-accent/25 underline-offset-4 hover:text-accent-dark"
            href="https://huggingface.co/datasets/shae2977/hinglish-youtube-sentiments-dataset"
            target="_blank"
            rel="noreferrer"
          >
            Sentiment dataset ↗
          </a>
        </div>
      </div>
    </section>
  );
}
