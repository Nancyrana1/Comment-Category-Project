import { useEffect } from "react";
import { SignIn, SignUp, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";

import Logo from "../components/Logo";
import { clerkAppearance } from "../lib/clerkAppearance";

const BENEFITS = [
  {
    title: "Sentiment + identity",
    body: "Positive, neutral and negative shares, plus race, religion, gender and disability references.",
  },
  {
    title: "English and Hinglish",
    body: "Trained models for English identity and a bilingual keyword fallback for Hinglish.",
  },
  {
    title: "Private by default",
    body: "Every saved video belongs to your account and stays in your personal workspace.",
  },
];

const SAMPLE_BARS = [
  { label: "Positive", value: 64, color: "bg-emerald-400" },
  { label: "Neutral", value: 23, color: "bg-slate-400" },
  { label: "Negative", value: 13, color: "bg-rose-400" },
];

export default function AuthPage({ initialMode = "signin" }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { isLoaded, isSignedIn } = useUser();

  const mode =
    params.get("mode") === "signup"
      ? "signup"
      : params.get("mode") === "signin"
        ? "signin"
        : initialMode;

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoaded, isSignedIn, navigate]);

  const setMode = (nextMode) => {
    const next = new URLSearchParams(params);
    if (nextMode === "signup") next.set("mode", "signup");
    else next.delete("mode");
    setParams(next, { replace: true });
  };

  if (!isLoaded || isSignedIn) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-paper">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-ink/10 border-t-accent" />
      </div>
    );
  }

  return (
    <main className="bg-paper">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.08fr_0.92fr]">
        {/* Brand panel */}
        <section className="relative hidden overflow-hidden bg-ink px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-28 top-24 h-96 w-96 rounded-full opacity-30 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(15,91,78,0.9) 0%, transparent 68%)",
            }}
          />

          <div className="relative">
            <Logo dark />
          </div>

          <div className="relative mt-16 max-w-lg">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8FD8CD]"
            >
              Comment intelligence, without the noise
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-5 font-display text-5xl leading-[1.02] tracking-[-0.02em] text-white xl:text-6xl"
            >
              Read the room.
              <br />
              <span className="italic text-[#8FD8CD]">Keep the context.</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-5 max-w-md text-sm leading-7 text-white/60"
            >
              CommentIQ turns public YouTube comments into sentiment and
              identity signals you can actually act on — without reading
              thousands of replies by hand.
            </motion.p>

            <ul className="mt-8 space-y-4">
              {BENEFITS.map((benefit, index) => (
                <motion.li
                  key={benefit.title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.15 + index * 0.06 }}
                  className="flex gap-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8FD8CD]/15 text-[#8FD8CD]">
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 12 12"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="m2.5 6.2 2.2 2.2 4.8-4.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {benefit.title}
                    </p>
                    <p className="mt-0.5 max-w-sm text-xs leading-5 text-white/50">
                      {benefit.body}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </div>

          {/* Sample analysis card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.35 }}
            className="relative mt-12 max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-white/55">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Sample analysis
              </div>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/40">
                Preview
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {SAMPLE_BARS.map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-white/50">{bar.label}</span>
                    <span className="font-mono text-white/70">{bar.value}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${bar.color}`}
                      style={{ width: `${bar.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {["Race: 18", "Religion: 9", "Gender: 24", "Disability: 4"].map(
                (chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/55"
                  >
                    {chip}
                  </span>
                ),
              )}
            </div>
          </motion.div>
        </section>

        {/* Auth form panel */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-8 sm:py-14">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <Logo />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                {mode === "signup" ? "Create your space" : "Welcome back"}
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight tracking-[-0.02em] text-ink sm:text-5xl">
                {mode === "signup"
                  ? "Start your comment space."
                  : "Sign in to your space."}
              </h1>
              <p className="mt-3 text-sm leading-6 text-ink-muted">
                {mode === "signup"
                  ? "Create an account to save every video analysis to your private history."
                  : "Pick up where you left off and keep every analyzed video in one place."}
              </p>
            </motion.div>

            <div className="mt-7 rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-7">
              <div
                className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-paper-deep p-1"
                role="tablist"
                aria-label="Sign in or create an account"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  onClick={() => setMode("signin")}
                  className={`rounded-full px-3 py-2 text-sm font-medium transition ${
                    mode === "signin"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signup"}
                  onClick={() => setMode("signup")}
                  className={`rounded-full px-3 py-2 text-sm font-medium transition ${
                    mode === "signup"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Create account
                </button>
              </div>

              <div className="min-h-[360px]">
                {mode === "signup" ? (
                  <SignUp
                    key="signup"
                    routing="virtual"
                    fallbackRedirectUrl="/dashboard"
                    appearance={clerkAppearance}
                  />
                ) : (
                  <SignIn
                    key="signin"
                    routing="virtual"
                    fallbackRedirectUrl="/dashboard"
                    appearance={clerkAppearance}
                  />
                )}
              </div>
            </div>

            <p className="mt-5 text-center text-xs leading-5 text-ink-muted">
              First time here? Use the{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="font-semibold text-accent hover:text-accent-dark"
              >
                Create account
              </button>{" "}
              tab. Already registered?{" "}
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="font-semibold text-accent hover:text-accent-dark"
              >
                Sign in
              </button>
              .
            </p>

            <p className="mt-3 text-center text-[11px] leading-5 text-ink-muted/80">
              By continuing you agree to keep analyses for your own account.
              Predictions are model estimates, not ground truth.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
