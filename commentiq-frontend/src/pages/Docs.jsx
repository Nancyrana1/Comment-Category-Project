import { useNavigate } from "react-router-dom";
import { useState } from "react";

import {
  IDENTITY_BY_MODEL,
  IDENTITY_DATASET,
  IDENTITY_DIMENSIONS,
  SENTIMENT_BY_MODEL,
  SENTIMENT_DATASET,
  formatAccuracy,
  formatScore,
} from "../lib/modelMetrics";

function sentimentSummary(id) {
  const m = SENTIMENT_BY_MODEL[id];
  return `${formatAccuracy(m.accuracy)} accuracy · ${formatScore(m.macro.f1)} macro F1 · ${formatScore(m.macro.precision)} precision · ${formatScore(m.macro.recall)} recall`;
}

function identitySummary(id) {
  const m = IDENTITY_BY_MODEL[id];
  if (!m?.macroAvg) return "Keyword fallback (not scored)";
  return `${formatScore(m.macroAvg.f1)} avg macro F1`;
}

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "models", label: "ML Models" },
  { id: "sentiment-labels", label: "Sentiment labels" },
  { id: "identity-labels", label: "Identity labels" },
  { id: "troubleshooting", label: "Troubleshooting" },
];

const MODEL_ROWS = [
  {
    id: "rule_based",
    name: "Rule-based baseline",
    badge: "Baseline",
    time: "Fast",
    accuracy: sentimentSummary("rule_based"),
    identity: identitySummary("rule_based"),
    best: "A quick, transparent baseline",
    desc: "Uses lightweight keyword and emoji cues for sentiment, plus bilingual keywords for Hinglish identity references. It is always available, but may miss context, sarcasm, or unfamiliar slang.",
  },
  {
    id: "tfidf",
    name: "TF-IDF + Logistic Regression",
    badge: "Recommended",
    time: "Fast CPU inference",
    accuracy: sentimentSummary("tfidf"),
    identity: identitySummary("tfidf"),
    best: "The default, strongest overall baseline",
    desc: "Learns weighted word and phrase patterns from annotated Hinglish YouTube comments and English identity annotations. It is the default model and the strongest overall on the held-out split.",
  },
  {
    id: "lstm",
    name: "LSTM",
    badge: "Trained",
    time: "CPU inference",
    accuracy: sentimentSummary("lstm"),
    identity: identitySummary("lstm"),
    best: "Sequence-aware sentiment",
    desc: "Reads token sequences to learn word-order patterns in comments. Its sentiment score is close to TF-IDF; the identity heads were trained on a 60,000-row sample.",
  },
  {
    id: "bert",
    name: "Multilingual BERT",
    badge: "Trained",
    time: "Slow on CPU",
    accuracy: sentimentSummary("bert"),
    identity: identitySummary("bert"),
    best: "Context-heavy multilingual text",
    desc: "Multilingual BERT with task heads. The sentiment head is rebuilt on frozen features; the identity head is an experimental capped CPU run on 1,500 rows.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Paste a YouTube URL",
    body: "Drop any video link — youtube.com/watch?v=… or youtu.be/… both work.",
  },
  {
    num: "02",
    title: "Pick a model",
    body: "Choose the rule-based baseline, TF-IDF, LSTM or BERT for sentiment and race/religion/gender/disability predictions.",
  },
  {
    num: "03",
    title: "Wait a moment",
    body: "CommentIQ fetches comments via the YouTube Data API v3, cleans the text, and runs inference.",
  },
  {
    num: "04",
    title: "Read the results",
    body: "See positive, neutral, and negative shares, identity-group breakdowns, and each comment's predicted sentiment and target references.",
  },
];

const SENTIMENTS = [
  { label: "Positive", color: "bg-emerald-50 border-emerald-200 text-emerald-800" },
  { label: "Neutral", color: "bg-slate-50 border-slate-200 text-slate-700" },
  { label: "Negative", color: "bg-rose-50 border-rose-200 text-rose-800" },
];

const TROUBLES = [
  {
    q: "Can't log in?",
    a: "Double-check your credentials. If you just signed up, check your email for a verification code from Clerk. You can also email nancyrana0341@gmail.com for help.",
  },
  {
    q: "YouTube link not working?",
    a: "Use the full URL — https://www.youtube.com/watch?v=… Private or age-restricted videos will return an error.",
  },
  {
    q: "Analysis is slow?",
    a: "LSTM and BERT inference run on CPU on this setup and can take longer; BERT is the slowest (roughly a minute for a few hundred comments). TF-IDF is the lightest trained model. All models fetch comments through the same YouTube API.",
  },
  {
    q: "No comments found?",
    a: "Comments may be disabled on that video, or the channel has restricted the API. Try a different video.",
  },
];

export default function Docs() {
  const navigate = useNavigate();
  const [active, setActive] = useState("overview");

  const scrollTo = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto flex max-w-6xl gap-12 px-6 py-14">
        {/* ── SIDEBAR ── */}
        <aside className="sticky top-28 hidden w-44 shrink-0 self-start md:block">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
            On this page
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className={`block w-full rounded-lg px-3 py-1.5 text-left text-sm transition ${
                  active === item.id
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-ink-muted hover:bg-ink/[0.04] hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="min-w-0 flex-1 space-y-20">
          {/* OVERVIEW */}
          <section id="overview" className="scroll-mt-28">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Documentation · v1.0
            </p>

            <h1 className="mb-6 font-display text-4xl leading-[1.05] tracking-[-0.02em] sm:text-5xl">
              Understanding CommentIQ
            </h1>

            <p className="mb-8 max-w-2xl text-lg leading-relaxed text-ink-muted">
              CommentIQ estimates the sentiment of YouTube comments and reads the
              race, religion, gender and disability groups a comment references.
              Paste a video link, choose a baseline or trained model, and review
              the results.
            </p>

            <div className="rounded-r-xl border-l-2 border-accent bg-white py-4 pl-5 pr-5 shadow-soft">
              <p className="text-sm leading-relaxed text-ink-muted">
                <strong className="text-ink">Who is this for?</strong> YouTubers,
                researchers, brand managers, and anyone who wants to understand
                audience sentiment without reading thousands of comments manually.
              </p>
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section id="how-it-works" className="scroll-mt-28">
            <h2 className="mb-2 font-display text-3xl tracking-[-0.02em]">How it works</h2>
            <p className="mb-8 text-sm text-ink-muted">
              Four steps from URL to insight.
            </p>

            <div className="space-y-0">
              {STEPS.map((step, i) => (
                <div key={i} className="group flex gap-6">
                  <div className="flex flex-col items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-white text-accent">
                      <span className="text-xs font-semibold">{step.num}</span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className="my-1 w-px flex-1 bg-ink/10" />
                    )}
                  </div>

                  <div className="pb-10">
                    <h3 className="mb-1 font-semibold text-ink">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ML MODELS */}
          <section id="models" className="scroll-mt-28">
            <h2 className="mb-2 font-display text-3xl tracking-[-0.02em]">ML Models</h2>
            <p className="mb-4 text-sm leading-6 text-ink-muted">
              Three trained models and a quick baseline, scored on held-out
              data the models never saw during training.
            </p>

            <div className="mb-6 grid gap-3 rounded-2xl border border-accent/20 bg-accent-soft/60 px-5 py-4 text-xs leading-6 text-ink-muted sm:grid-cols-2">
              <p>
                <strong className="font-semibold text-ink">
                  Sentiment test set:
                </strong>{" "}
                {SENTIMENT_DATASET.test} comments from{" "}
                {SENTIMENT_DATASET.testVideos} unseen Hinglish videos (grouped
                split from {SENTIMENT_DATASET.total.toLocaleString()} labeled
                comments across {SENTIMENT_DATASET.videos} videos).
              </p>
              <p>
                <strong className="font-semibold text-ink">
                  Identity test set:
                </strong>{" "}
                {IDENTITY_DATASET.test.toLocaleString()} English comments from a{" "}
                {IDENTITY_DATASET.total.toLocaleString()}-comment dataset. The
                BERT identity run used a 2,000-row test sample.
              </p>
            </div>

            <div className="space-y-4">
              {MODEL_ROWS.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft transition-colors hover:border-accent/40"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-3">
                    <h3 className="font-semibold text-ink">{m.name}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        m.badge !== "Baseline"
                          ? "border-accent/20 bg-accent-soft text-accent"
                          : "border-ink/10 bg-paper-deep text-ink-muted"
                      }`}
                    >
                      {m.badge}
                    </span>
                  </div>

                  <p className="mb-4 text-sm leading-relaxed text-ink-muted">
                    {m.desc}
                  </p>

                  <div className="space-y-1.5 border-t border-ink/5 pt-3 text-xs leading-5 text-ink-muted">
                    <p>
                      <span className="font-medium text-ink">Sentiment</span> —{" "}
                      {m.accuracy}
                    </p>
                    <p>
                      <span className="font-medium text-ink">Identity</span> —{" "}
                      {m.identity}
                    </p>
                    <p>
                      <span className="font-medium text-ink">Speed</span> — {m.time}
                      {" · "}
                      <span className="font-medium text-ink">Best for</span> —{" "}
                      {m.best}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-ink/10 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink/10 text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                      <th className="px-4 py-3 font-medium">Identity model</th>
                      {IDENTITY_DIMENSIONS.map((dim) => (
                        <th key={dim.id} className="px-3 py-3 text-right font-medium">
                          {dim.label}
                          <br />
                          <span className="normal-case tracking-normal">
                            acc / macro F1
                          </span>
                        </th>
                      ))}
                      <th className="px-4 py-3 text-right font-medium">
                        Avg macro F1
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {["rule_based", "tfidf", "lstm", "bert"].map((id) => {
                      const model = IDENTITY_BY_MODEL[id];
                      return (
                        <tr
                          key={id}
                          className="border-b border-ink/5 last:border-0"
                        >
                          <td className="px-4 py-3 font-medium text-ink">
                            {model.name}
                          </td>
                          {IDENTITY_DIMENSIONS.map((dim) => {
                            const cell = model.dimensions?.[dim.id];
                            return (
                              <td
                                key={dim.id}
                                className="px-3 py-3 text-right font-mono text-ink"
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
                          <td className="px-4 py-3 text-right font-mono font-semibold text-ink">
                            {model.macroAvg
                              ? formatScore(model.macroAvg.f1)
                              : "Not scored"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-ink/10 px-4 py-3 text-xs leading-5 text-ink-muted">
                Identity accuracy is dominated by the{" "}
                <code className="font-mono">none</code> class, which is why
                macro F1 is the more honest measure for rare groups. Rule-based
                identity is a Hinglish keyword fallback and has no held-out
                score.
              </p>
            </div>
          </section>

          {/* SENTIMENT LABELS */}
          <section id="sentiment-labels" className="scroll-mt-28">
            <h2 className="mb-2 font-display text-3xl tracking-[-0.02em]">
              Sentiment labels
            </h2>
            <p className="mb-6 text-sm text-ink-muted">
              Each comment receives one predicted sentiment label.
            </p>

            <div className="mb-5 flex flex-wrap gap-2">
              {SENTIMENTS.map((c) => (
                <span
                  key={c.label}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${c.color}`}
                >
                  {c.label}
                </span>
              ))}
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm leading-relaxed text-amber-900">
              <strong>Note:</strong> These are model estimates, not ground truth.
              The training set has a single annotator and focuses on entertainment
              videos, so performance may vary by topic.
            </div>
          </section>

          {/* IDENTITY LABELS */}
          <section id="identity-labels" className="scroll-mt-28">
            <h2 className="mb-2 font-display text-3xl tracking-[-0.02em]">
              Identity labels
            </h2>
            <p className="mb-6 text-sm text-ink-muted">
              Every comment also receives one predicted label for each identity
              dimension. A comment can reference more than one dimension.
            </p>

            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              {[
                { title: "Race", values: "none, white, black, asian, latino, other" },
                { title: "Religion", values: "none, christian, muslim, jewish, hindu, buddhist, atheist, other" },
                { title: "Gender", values: "none, male, female, transgender, other" },
                { title: "Disability", values: "none, disability" },
              ].map((dimension) => (
                <div
                  key={dimension.title}
                  className="rounded-xl border border-ink/10 bg-white px-4 py-3"
                >
                  <p className="text-sm font-semibold text-ink">
                    {dimension.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{dimension.values}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm leading-relaxed text-amber-900">
              <strong>Note:</strong> Identity labels show which group a comment
              references or targets. They are not hate-speech or intent labels.
              The trained identity models use English annotations; Hinglish
              comments use a bilingual keyword fallback until labelled Hinglish
              identity data is available.
            </div>
          </section>

          {/* TROUBLESHOOTING */}
          <section id="troubleshooting" className="scroll-mt-28">
            <h2 className="mb-2 font-display text-3xl tracking-[-0.02em]">
              Troubleshooting
            </h2>
            <p className="mb-8 text-sm text-ink-muted">
              Common issues and how to fix them.
            </p>

            <div className="space-y-4">
              {TROUBLES.map((t, i) => (
                <details
                  key={i}
                  className="group overflow-hidden rounded-xl border border-ink/10 bg-white"
                >
                  <summary className="flex cursor-pointer select-none list-none items-center justify-between px-5 py-4 font-medium text-ink transition hover:bg-paper-deep/50">
                    {t.q}
                    <span className="text-lg text-ink-muted transition-transform duration-200 group-open:rotate-180">
                      ↓
                    </span>
                  </summary>
                  <p className="border-t border-ink/5 px-5 pb-4 pt-3 text-sm leading-relaxed text-ink-muted">
                    {t.a}
                  </p>
                </details>
              ))}
            </div>

            {/* CTA at bottom */}
            <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-ink/10 pt-10 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium text-ink">Still stuck?</p>
                <p className="text-sm text-ink-muted">
                  Reach out via the contact form — replies usually arrive within a day.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => navigate("/#contact")}
                  className="rounded-full border border-ink/15 px-4 py-2 text-sm text-ink-muted transition hover:border-ink/30 hover:text-ink"
                >
                  Contact
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-soft"
                >
                  Sign in
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
