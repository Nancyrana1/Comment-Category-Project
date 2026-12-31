export function getVideoThumbnail(data) {
  if (!data) return "";
  if (data.thumbnail) return data.thumbnail;
  if (data.video_id) {
    return `https://i.ytimg.com/vi/${data.video_id}/hqdefault.jpg`;
  }
  return "";
}

export function getCommentScope(data) {
  const shown = Number(data?.total_comments ?? data?.comments?.length ?? 0) || 0;
  const videoTotal =
    Number(data?.total_video_comments) > 0
      ? Number(data.total_video_comments)
      : null;
  const scope = `Top ${shown} comment${shown === 1 ? "" : "s"} by relevance`;
  let totalLabel = null;
  if (videoTotal) {
    totalLabel =
      videoTotal > shown
        ? `~${videoTotal.toLocaleString()} total comments on YouTube`
        : `${videoTotal.toLocaleString()} total comments on YouTube`;
  }
  return { shown, videoTotal, scope, totalLabel };
}
