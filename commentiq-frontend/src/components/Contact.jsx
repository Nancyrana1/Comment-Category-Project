import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const SUCCESS_TOAST_MS = 4500;

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const inputClass =
  "w-full px-4 py-3 text-sm text-white placeholder:text-white/55 " +
  "bg-white/[0.04] border border-white/10 rounded-xl outline-none transition " +
  "hover:border-white/20 focus:border-[#8FD8CD]/60 " +
  "focus:ring-2 focus:ring-[#8FD8CD]/15";

export default function Contact() {
  const [form, setForm]           = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState(null);

  useEffect(() => {
    if (!submitted) return;
    const t = setTimeout(() => setSubmitted(false), SUCCESS_TOAST_MS);
    return () => clearTimeout(t);
  }, [submitted]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitted(false);

    if (!form.name || !form.email || !form.message) {
      setError("Please fill in all fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        }),
      });

      let data = null;
      try { data = await res.json(); } catch { /* non-JSON */ }

      if (!res.ok) {
        const detail = (data && (data.detail || data.message)) || `Request failed (${res.status})`;
        const msg = Array.isArray(detail)
          ? detail.map((d) => d.msg || d).join(" ")
          : String(detail);
        setError(msg);
        return;
      }

      setSubmitted(true);
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setError(err?.message || "Could not reach the server. Is the API running?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-ink px-6 py-24 md:px-12"
    >
      {/* Subtle radial glow */}
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-[400px] w-[600px] opacity-10"
        style={{
          background: "radial-gradient(ellipse at bottom right, #8FD8CD 0%, transparent 60%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="grid items-start gap-16 md:grid-cols-2">

          {/* ── LEFT — editorial text ── */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            viewport={{ once: true }}
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#8FD8CD]">
              Contact
            </p>

            <h2 className="mb-6 font-display text-4xl leading-tight tracking-[-0.02em] text-white sm:text-5xl">
              Have a question?
              <br />
              <span className="text-white/75">Let&apos;s talk.</span>
            </h2>

            <p className="mb-10 max-w-sm text-base leading-relaxed text-white/75">
              Whether it&apos;s a bug, an idea, or just feedback — every message
              gets read. Reply usually within a day or two.
            </p>

            {/* Info rows — no cards, just clean lines */}
            <div className="space-y-5 border-t border-white/10 pt-8">
              <div className="flex items-start gap-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8FD8CD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Email</p>
                  <a
                    href="mailto:nancyrana0341@gmail.com"
                    className="mt-0.5 block text-sm text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-[#8FD8CD]"
                  >
                    nancyrana0341@gmail.com
                  </a>
                  <p className="mt-0.5 text-sm text-white/65">
                    Replies within 1–2 business days
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8FD8CD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-white">GitHub</p>
                  <a
                    href="https://github.com/Nancyrana1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 block text-sm text-white/75 transition hover:text-[#8FD8CD]"
                  >
                    github.com/Nancyrana1
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── RIGHT — form ── */}
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            viewport={{ once: true }}
            className="space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wider text-white/75">
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wider text-white/75">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-wider text-white/75">
                Message
              </label>
              <textarea
                name="message"
                rows={6}
                placeholder="What's on your mind?"
                value={form.message}
                onChange={handleChange}
                className={`${inputClass} min-h-[140px] resize-y`}
              />
            </div>

            <motion.button
              whileHover={{ scale: submitting ? 1 : 1.02 }}
              whileTap={{ scale: submitting ? 1 : 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-white py-3.5 text-sm font-semibold text-ink transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Sending…" : "Send message →"}
            </motion.button>

            <AnimatePresence mode="wait">
              {error && (
                <motion.p
                  key="error"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  role="alert"
                  className="rounded-xl border border-red-900/50 bg-red-950/40 px-4 py-3 text-sm text-red-400"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {submitted && (
                <motion.p
                  key="success"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                  role="status"
                  className="rounded-xl border border-emerald-900/50 bg-emerald-950/40 px-4 py-3 text-center text-sm font-medium text-emerald-400"
                >
                  Message sent. Thank you!
                </motion.p>
              )}
            </AnimatePresence>
          </motion.form>

        </div>
      </div>
    </section>
  );
}
