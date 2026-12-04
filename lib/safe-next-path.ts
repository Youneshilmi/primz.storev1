export function getSafeNextPath(value: string | null, origin: string, fallback = "/questionnaire") {
  if (!value) return fallback;
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || !url.pathname.startsWith("/") || url.pathname.startsWith("//")) {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
