import { Link } from "react-router-dom";

import Logo from "./Logo";

const PRODUCT_LINKS = [
  { to: "/#features", label: "Features" },
  { to: "/#models", label: "Models" },
  { to: "/docs", label: "Documentation" },
];

const ACCOUNT_LINKS = [
  { to: "/login", label: "Sign in" },
  { to: "/dashboard", label: "My videos" },
  { to: "/#contact", label: "Contact" },
];

export default function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-ink-muted">
            Sentiment and identity-aware analysis for English and Hinglish
            YouTube comments.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-[11px] text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Predictions, not ground truth
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink">
            Product
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            {PRODUCT_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="transition hover:text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink">
            Account
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
            {ACCOUNT_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="transition hover:text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="https://github.com/Nancyrana1"
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-ink"
              >
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p>© {new Date().getFullYear()} CommentIQ. All rights reserved.</p>
          <p>Built for creators, researchers and brand teams.</p>
        </div>
      </div>
    </footer>
  );
}
