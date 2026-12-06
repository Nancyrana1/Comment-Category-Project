const MODELS = [
  {
    name: "Rule-based",
    mark: "R",
    status: "Always available",
    description:
      "A quick keyword-and-emoji baseline. Useful for a fast read, but it does not understand context.",
    detail: "No training required",
    accent: "bg-slate-100 text-slate-700",
  },
  {
    name: "TF-IDF",
    subtitle: "With logistic regression",
    mark: "TF",
    status: "Recommended",
    description:
      "A lightweight model that learns useful word and phrase patterns from labeled Hinglish comments and English identity annotations.",
    detail: "Held-out scores in backend/TRAINING.md",
    accent: "bg-emerald-100 text-emerald-800",
    featured: true,
  },
  {
    name: "LSTM",
    subtitle: "Long Short-Term Memory",
    mark: "L",
    status: "Trained",
    description:
      "A sequence model that reads comments in order to learn patterns across neighboring words.",
    detail: "Held-out scores in backend/TRAINING.md",
    accent: "bg-violet-100 text-violet-800",
  },
  {
    name: "BERT",
    subtitle: "Multilingual transformer",
    mark: "B",
    status: "Trained",
    description:
      "A multilingual transformer that captures richer context. It is the heaviest option on CPU.",
    detail: "Heavy on CPU; see backend/TRAINING.md",
    accent: "bg-sky-100 text-sky-800",
  },
];

export default function Models() {
  return (
    <section className="relative overflow-hidden bg-paper px-5 py-20 sm:px-8 sm:py-24">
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
            Switch models on any video analysis.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODELS.map((model) => (
            <article
              key={model.name}
              className={`group relative flex min-h-[320px] flex-col overflow-hidden rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7 ${
                model.featured
                  ? "border-ink bg-ink text-white shadow-lg shadow-ink/10"
                  : "border-ink/10 bg-white text-ink shadow-sm"
              }`}
            >
              {model.featured && (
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
                <div className="mb-8 flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold ${
                      model.featured
                        ? "bg-white/10 text-white"
                        : "bg-paper-deep text-ink"
                    }`}
                    aria-hidden="true"
                  >
                    {model.mark}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                      model.featured ? "bg-white/10 text-white/80" : model.accent
                    }`}
                  >
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle" />
                    {model.status}
                  </span>
                </div>

                <h3 className="text-2xl font-semibold tracking-tight">
                  {model.name}
                </h3>
                {model.subtitle && (
                  <p
                    className={`mt-1 text-xs ${
                      model.featured ? "text-white/40" : "text-ink-muted/70"
                    }`}
                  >
                    {model.subtitle}
                  </p>
                )}
                <p
                  className={`mt-4 text-sm leading-6 ${
                    model.featured ? "text-white/60" : "text-ink-muted"
                  }`}
                >
                  {model.description}
                </p>
              </div>

              <div
                className={`relative mt-auto border-t pt-5 ${
                  model.featured ? "border-white/10" : "border-ink/10"
                }`}
              >
                <p
                  className={`text-xs ${
                    model.featured ? "text-white/40" : "text-ink-muted/80"
                  }`}
                >
                  {model.detail}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white/80 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-xs leading-6 text-ink-muted">
            Model scores depend on the dataset and training run. Reproduce the
            held-out evaluation with the commands in backend/TRAINING.md; scores
            are not a guarantee for every channel or topic.
          </p>
          <a
            className="shrink-0 text-xs font-semibold text-accent underline decoration-accent/25 underline-offset-4 hover:text-accent-dark"
            href="https://huggingface.co/datasets/shae2977/hinglish-youtube-sentiments-dataset"
            target="_blank"
            rel="noreferrer"
          >
            Dataset details ↗
          </a>
        </div>

        <p className="mt-5 text-xs leading-5 text-ink-muted/70">
          BERT and identity models use the same selected model family where
          trained, with a bilingual keyword fallback for Hinglish identity
          references. Model scores are evaluation results, not guarantees for
          every video.
        </p>
      </div>
    </section>
  );
}
