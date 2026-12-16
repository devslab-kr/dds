const origin = "https://admin.devslab.kr";
const slugs = new Set(["privacy", "terms", "refund", "service"]);
const inFlight = new Map();

function language(value) {
  if (typeof value !== "string" || !/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(value) || value.length > 35) return;
  try {
    const locale = Intl.getCanonicalLocales(value)[0];
    if (locale && locale.length <= 35) return locale;
  } catch {
    // Leave an unsupported document language to the service default.
  }
}

function parseLinks(data, id, requested) {
  if (data?.serviceId !== id || data.schemaVersion !== 1 ||
      !Array.isArray(data.links) || data.links.length > slugs.size) return [];
  const seen = new Set();
  const links = [];
  for (const item of data.links) {
    if (!item || !slugs.has(item.slug) || seen.has(item.slug)) continue;
    const { slug, href, label, locale } = item;
    if (!locale || language(locale) !== locale || typeof label !== "string" ||
        !label.trim() || label.length > 200 || typeof href !== "string") continue;
    // Accept only Admin's HTML route for this service. No redirects or arbitrary URLs.
    const prefix = origin + "/policies/v4/services/" + id + "/" + slug + "/";
    if (!href.startsWith(prefix)) continue;
    const tag = href.slice(prefix.length);
    if (!tag || language(tag) !== tag || (requested && tag !== requested)) continue;
    if (locale !== tag && locale !== "en" && locale !== "ko") continue;
    seen.add(slug);
    links.push({ slug, href, label, locale, ...(slug === "privacy" ? { emphasis: true } : {}) });
  }
  return links;
}

async function requestLinks(url, id, locale) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    return response.ok ? parseLinks(await response.json(), id, locale) : [];
  } finally {
    clearTimeout(timeout);
  }
}

// Only browser mounts request a manifest. Share pending reads, never persist published links.
export async function loadPolicyLinks(serviceId, locale) {
  if (typeof window === "undefined" || typeof serviceId !== "string" || serviceId.length > 64 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(serviceId)) return [];
  const requested = language(locale);
  const url = origin + "/api/public/policies/v4/services/" + serviceId + "/links" +
    (requested ? "/" + requested : "");
  if (!inFlight.has(url)) {
    inFlight.set(url, requestLinks(url, serviceId, requested)
      .catch(() => [])
      .finally(() => inFlight.delete(url)));
  }
  return inFlight.get(url);
}

export function mergePolicyLinks(links, policies) {
  if (!policies.length) return links;
  const seen = new Set(links.map((link) => link.href));
  return [...links, ...policies.filter((link) => !seen.has(link.href))];
}
