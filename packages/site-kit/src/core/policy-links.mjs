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
  if ((typeof window === "undefined" && globalThis.navigator?.product !== "ReactNative") || typeof serviceId !== "string" || serviceId.length > 64 ||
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

/** Subscribe to one site's published links. Supply a locale or follow <html lang>. */
export function observePolicyLinks(serviceId, locale, onChange) {
  let generation = 0;
  let disposed = false;
  const root = typeof document !== "undefined" ? document.documentElement : null;
  function load() {
    if (disposed) return;
    const current = ++generation;
    onChange([]);
    if (!serviceId) return;
    void loadPolicyLinks(serviceId, locale || root?.lang || undefined).then((links) => {
      if (!disposed && current === generation) onChange(links);
    });
  }
  load();
  const observer = serviceId && !locale && root && typeof MutationObserver !== "undefined"
    ? new MutationObserver(load) : null;
  if (observer) observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
  return () => { disposed = true; observer?.disconnect(); };
}

/** Plain HTML / Ionic: append to a navigation list, retaining the product's own links. */
export function mountPolicyLinks(list, policyServiceId, locale) {
  const added = [];
  function clear() {
    for (const element of added) element.remove();
    added.length = 0;
  }
  const stop = observePolicyLinks(policyServiceId, locale, links => {
    clear();
    const existing = new Set(Array.from(list.querySelectorAll("a[href]"), a => a.href));
    for (const link of links) {
      if (existing.has(link.href)) continue;
      const item = list.ownerDocument.createElement("li");
      const anchor = list.ownerDocument.createElement("a");
      anchor.href = link.href;
      anchor.hreflang = anchor.lang = link.locale;
      anchor.dataset.ddsPolicyLink = link.slug;
      if (link.emphasis) anchor.className = "site-link--emphasis";
      anchor.textContent = link.label;
      item.append(anchor);
      list.append(item);
      added.push(item);
    }
  });
  return () => { stop(); clear(); };
}
