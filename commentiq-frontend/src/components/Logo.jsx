import { Link } from "react-router-dom";

export function LogoMark({ className = "h-9 w-9", dark = false }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect
        width="40"
        height="40"
        rx="12"
        fill={dark ? "#F7F5F0" : "#0B1220"}
      />
      <path
        d="M11 12.25h18a2.75 2.75 0 0 1 2.75 2.75v9A2.75 2.75 0 0 1 29 26.75h-8.3L15 31v-4.25h-4A2.75 2.75 0 0 1 8.25 24v-9A2.75 2.75 0 0 1 11 12.25Z"
        fill={dark ? "#0B1220" : "#F7F5F0"}
      />
      <rect x="12.5" y="17" width="3.4" height="6" rx="1.7" fill="#0F5B4E" />
      <rect x="18.3" y="15" width="3.4" height="8" rx="1.7" fill="#0F5B4E" />
      <rect x="24.1" y="18.6" width="3.4" height="4.4" rx="1.7" fill="#0F5B4E" />
    </svg>
  );
}

export default function Logo({
  to = "/",
  dark = false,
  className = "",
  onClick,
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`group inline-flex items-center gap-2.5 ${className}`}
      aria-label="CommentIQ home"
    >
      <LogoMark dark={dark} className="h-9 w-9 shrink-0" />
      <span
        className={`text-[1.05rem] font-semibold tracking-[-0.03em] ${
          dark ? "text-white" : "text-ink"
        }`}
      >
        Comment
        <span className={dark ? "text-[#8FD8CD]" : "text-accent"}>IQ</span>
      </span>
    </Link>
  );
}
