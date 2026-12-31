// A Hinglish movie-review video with public comments, used for the one-click
// sample analysis on the landing page and dashboard.
export const SAMPLE_VIDEO_URL = "https://www.youtube.com/watch?v=WshNJefWEP8";
export const SAMPLE_VIDEO_LABEL = "Try a sample Hinglish video";

export const EXAMPLE_VIDEO_URL =
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
export const EXAMPLE_SHORT_URL = "https://youtu.be/dQw4w9WgXcQ";

const YOUTUBE_URL_PATTERN =
  /(?:youtube\.com\/(?:watch\?[^#\s]*\bv=|shorts\/)|youtu\.be\/)[a-zA-Z0-9_-]{11}/i;

export function isValidYouTubeUrl(value) {
  return YOUTUBE_URL_PATTERN.test(String(value || "").trim());
}

export function youtubeUrlError(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) {
    return `Please paste a YouTube video link — for example ${EXAMPLE_VIDEO_URL}`;
  }
  if (!isValidYouTubeUrl(trimmed)) {
    return `That doesn't look like a YouTube video link. Use a full URL like ${EXAMPLE_VIDEO_URL} or ${EXAMPLE_SHORT_URL}.`;
  }
  return "";
}
