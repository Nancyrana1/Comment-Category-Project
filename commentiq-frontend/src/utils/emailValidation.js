const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailFormat(email) {
  return emailRegex.test(String(email || "").trim());
}

const mxCache = new Map();

export async function emailDomainHasMx(email) {
  const value = String(email || "").trim();
  if (!isValidEmailFormat(value)) return false;

  const domain = value.split("@")[1]?.toLowerCase();
  if (!domain) return false;

  if (mxCache.has(domain)) return mxCache.get(domain);

  const promise = (async () => {
    try {
      // DNS-over-HTTPS MX check (domain can receive email)
      const res = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`,
        { headers: { Accept: "application/dns-json" } }
      );
      if (!res.ok) return false;
      const data = await res.json();
      return Array.isArray(data?.Answer) && data.Answer.length > 0;
    } catch {
      return false;
    }
  })();

  mxCache.set(domain, promise);
  return promise;
}

