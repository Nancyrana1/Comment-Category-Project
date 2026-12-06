import { useState } from "react";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { Link, useLocation } from "react-router-dom";

import Logo from "./Logo";

const NAV_LINKS = [
  { to: "/#features", label: "Features" },
  { to: "/#models", label: "Models" },
  { to: "/docs", label: "Docs" },
];

function MenuIcon({ open }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M6 6l12 12" />
          <path d="M18 6 6 18" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const hideAuthButton = pathname === "/dashboard";

  return (
    <nav className="sticky top-0 z-50 border-b border-ink/10 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo onClick={() => setOpen(false)} />

        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-full px-3.5 py-2 text-sm text-ink-muted transition hover:bg-ink/[0.04] hover:text-ink"
            >
              {link.label}
            </Link>
          ))}

          <SignedIn>
            <Link
              to="/dashboard"
              className="rounded-full px-3.5 py-2 text-sm text-ink-muted transition hover:bg-ink/[0.04] hover:text-ink"
            >
              My videos
            </Link>
          </SignedIn>

          {!hideAuthButton && (
            <span className="mx-2 h-5 w-px bg-ink/10" aria-hidden="true" />
          )}

          {!hideAuthButton && (
            <SignedOut>
              <Link
                to="/login"
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
              >
                Sign in
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </SignedOut>
          )}

          <SignedIn>
            <UserButton
              afterSignOutUrl="/"
              appearance={{ elements: { avatarBox: "h-9 w-9" } }}
            />
          </SignedIn>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 text-ink md:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          <MenuIcon open={open} />
        </button>
      </div>

      {open && (
        <div className="border-t border-ink/10 bg-paper px-5 pb-6 pt-4 md:hidden">
          <div className="space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm text-ink-muted transition hover:bg-ink/[0.04] hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
            <SignedIn>
              <Link
                to="/dashboard"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm text-ink-muted transition hover:bg-ink/[0.04] hover:text-ink"
              >
                My videos
              </Link>
            </SignedIn>
          </div>

          <div className="mt-4 border-t border-ink/10 pt-4">
            {!hideAuthButton && (
              <SignedOut>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white"
                >
                  Sign in
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 8h10M9 4l4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </SignedOut>
            )}

            <SignedIn>
              <div className="flex items-center gap-3 px-1">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{ elements: { avatarBox: "h-9 w-9" } }}
                />
                <span className="text-sm text-ink-muted">Your account</span>
              </div>
            </SignedIn>
          </div>
        </div>
      )}
    </nav>
  );
}
