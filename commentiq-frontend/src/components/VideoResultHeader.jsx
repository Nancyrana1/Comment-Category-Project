import { useState } from "react";

import { getCommentScope, getVideoThumbnail } from "../lib/video";

export default function VideoResultHeader({ data, badge = null, action = null }) {
  const [imageFailed, setImageFailed] = useState(false);
  const title = data?.video_title || "YouTube video";
  const thumbnail = getVideoThumbnail(data);
  const { scope, totalLabel } = getCommentScope(data);
  const videoUrl = data?.video_url || "#";

  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      <a
        href={videoUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${title} on YouTube`}
        className="relative block aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-paper-deep sm:w-48"
      >
        {thumbnail && !imageFailed ? (
          <img
            src={thumbnail}
            alt={`Thumbnail for ${title}`}
            className="h-full w-full object-cover"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink to-accent text-xs font-medium uppercase tracking-[0.16em] text-white/80">
            Watch on YouTube
          </span>
        )}
      </a>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          Video analysis
        </p>
        <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.015em] text-ink sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          {data?.channel_title ? (
            <span className="font-medium text-ink-soft">{data.channel_title}</span>
          ) : null}
          {data?.channel_title && data?.video_id ? " · " : ""}
          {data?.video_id ? `Video ID: ${data.video_id}` : ""}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <span className="rounded-full border border-ink/10 bg-paper px-2.5 py-1">
            {scope}
          </span>
          {totalLabel && (
            <span className="rounded-full border border-ink/10 bg-paper px-2.5 py-1">
              {totalLabel}
            </span>
          )}
          {badge}
        </div>

        {action && <div className="mt-3 flex flex-wrap items-center gap-4">{action}</div>}
      </div>
    </div>
  );
}
