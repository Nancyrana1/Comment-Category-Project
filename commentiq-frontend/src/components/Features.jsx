import { motion } from "framer-motion";

const IconChart = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
    <line x1="2" y1="20" x2="22" y2="20" />
  </svg>
);

const IconShield = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const IconZap = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const IconLayers = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const SENTIMENT_SAMPLE = [
  { label: "Positive", value: 64, color: "bg-emerald-400" },
  { label: "Neutral", value: 23, color: "bg-slate-400" },
  { label: "Negative", value: 13, color: "bg-rose-400" },
];

export default function Features() {
  return (
    <section className="overflow-hidden bg-white px-5 py-24 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          viewport={{ once: true }}
          className="mb-14"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            What you get
          </p>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h2 className="max-w-xl font-display text-4xl leading-tight tracking-[-0.02em] text-ink sm:text-5xl">
              Everything to understand
              <br />
              <span className="italic text-accent">your audience.</span>
            </h2>
            <p className="max-w-xs text-sm leading-6 text-ink-muted md:text-right">
              Built for creators who want a clear read on the conversation, not
              another dashboard to ignore.
            </p>
          </div>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            viewport={{ once: true }}
            className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-ink p-8 text-white md:col-span-7 sm:p-10"
          >
            <div
              aria-hidden="true"
              className="absolute right-0 top-0 h-64 w-64 rounded-full opacity-20 blur-2xl"
              style={{
                background:
                  "radial-gradient(circle, #8FD8CD 0%, transparent 70%)",
                transform: "translate(30%, -30%)",
              }}
            />

            <div className="relative">
              <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                <IconChart />
              </div>
              <h3 className="mb-3 font-display text-2xl leading-snug text-white sm:text-3xl">
                Sentiment, at a glance
              </h3>
              <p className="max-w-md text-sm leading-6 text-white/75">
                Compare positive, neutral and negative shares for comments
                classified by the selected model.
              </p>
            </div>

            <div className="relative mt-8 space-y-2.5">
              {SENTIMENT_SAMPLE.map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-white/75">{item.label}</span>
                    <span className="font-mono text-white/90">
                      {item.value}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            viewport={{ once: true }}
            className="flex min-h-[300px] flex-col justify-between rounded-3xl bg-sand p-8 md:col-span-5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 text-accent">
              <IconShield />
            </div>

            <div className="mt-6">
              <h3 className="mb-2 font-display text-2xl leading-snug text-ink">
                Hinglish-aware text
              </h3>
              <p className="text-sm leading-6 text-ink-muted">
                Preprocessing keeps emoji and Devanagari signals while cleaning
                informal Roman-script comments.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {["Emoji tokens", "Devanagari", "Hinglish", "Mentions"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-ink/10 bg-white/60 px-3 py-1 text-xs text-ink-muted"
                  >
                    {tag}
                  </span>
                ),
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            viewport={{ once: true }}
            className="flex min-h-[250px] flex-col justify-between rounded-3xl bg-accent-soft p-8 md:col-span-5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 text-accent">
              <IconLayers />
            </div>

            <div className="mt-6">
              <h3 className="mb-2 font-display text-2xl text-ink">
                Model status
              </h3>
              <p className="mb-5 text-sm leading-6 text-ink-muted">
                TF-IDF is the default. Compare it with the trained LSTM and BERT
                models, or drop back to the quick rule-based baseline.
              </p>
            </div>

            <div className="space-y-2 border-t border-ink/10 pt-4">
              {[
                { name: "TF-IDF", label: "Default · 70.3% accuracy" },
                { name: "LSTM", label: "Trained · 67.8% accuracy" },
                { name: "BERT", label: "Trained · 64.1% accuracy" },
                { name: "Rules", label: "Baseline · 58.1% accuracy" },
              ].map((item) => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className="w-14 font-mono text-xs font-medium text-ink">
                    {item.name}
                  </span>
                  <span className="ml-auto text-xs text-ink-muted">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            viewport={{ once: true }}
            className="flex flex-col items-start gap-6 rounded-3xl border border-ink/15 bg-white p-8 sm:flex-row sm:items-center md:col-span-7"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-white">
              <IconZap />
            </div>

            <div>
              <h3 className="mb-2 font-display text-2xl text-ink">
                Evaluate, then compare
              </h3>
              <p className="text-sm leading-6 text-ink-muted">
                Every trained model is scored on held-out data the model never
                saw. Sentiment splits by whole video to reduce leakage, and
                full precision, recall and F1 tables are published on this
                page.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
