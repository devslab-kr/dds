import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import test from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import { compile } from "svelte/compiler";

const { JSDOM } = createRequire(new URL("../packages/site-kit/package.json", import.meta.url))("jsdom");

// Compile the published Svelte source in memory for both runtimes. Neither
// adapter requires a built workspace, a test server, or a registry request.
test("Vue and Svelte hydrate policy list items and discard outdated service and language responses", async (t) => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "svelte" || specifier === "svelte/reactivity") {
        return next(specifier, { ...context, conditions: [...context.conditions, "browser"] });
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      const file = new URL(url);
      if (!file.pathname.endsWith("/PolicyLinks.svelte")) return next(url, context);
      const generate = file.search === "?ssr" ? "server" : "client";
      const source = compile(readFileSync(file, "utf8"), { filename: file.pathname, generate }).js.code;
      return { format: "module", shortCircuit: true, source };
    },
  });
  t.after(() => hooks.deregister());
  const { window } = new JSDOM('<html lang="ko"><body><ul id="vue"></ul><ul id="svelte"></ul></body></html>');
  t.after(() => window.close());
  for (const key of ["window", "document", "Node", "Element", "Text", "HTMLElement", "SVGElement", "MutationObserver"]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  const pending = [];
  t.mock.method(globalThis, "fetch", (url) => new Promise((resolve) => pending.push({ url, resolve })));
  const { createSSRApp, h, reactive } = await import("vue");
  const { renderToString } = await import("vue/server-renderer");
  const { PolicyLinks: VueLinks } = await import("../packages/site-kit/src/vue/index.mjs");
  const { render } = await import("svelte/server");
  const { default: ServerLinks } = await import("../packages/site-kit/src/svelte/PolicyLinks.svelte?ssr");
  const { PolicyLinks: SvelteLinks } = await import("../packages/site-kit/src/svelte/index.mjs");
  const { hydrate, unmount } = await import("svelte");
  const { SvelteMap } = await import("svelte/reactivity");
  const vue = document.querySelector("#vue"), svelte = document.querySelector("#svelte");
  const state = reactive({ policyServiceId: "first" });
  const settings = new SvelteMap(Object.entries(state));
  const props = {
    get policyServiceId() { return settings.get("policyServiceId"); },
    get locale() { return settings.get("locale"); },
  };
  const app = () => createSSRApp({ render: () => h(VueLinks, { ...state }) });
  vue.innerHTML = await renderToString(app());
  svelte.innerHTML = render(ServerLinks, { props }).body;
  assert.equal(document.querySelectorAll("li").length, 0);
  assert.equal(pending.length, 0);
  const client = app();
  client.mount(vue);
  const component = hydrate(SvelteLinks, { target: svelte, props, recover: false });
  await settle();
  const api = "https://admin.devslab.kr/api/public/policies/v4/services/";
  assert.deepEqual(pending.map(({ url }) => url), [api + "first/links/ko"]);
  document.documentElement.lang = "en";
  await settle();
  assert.equal(pending[1].url, api + "first/links/en");
  state.policyServiceId = "second";
  settings.set("policyServiceId", "second");
  await settle();
  assert.equal(pending[2].url, api + "second/links/en");
  function reply(index, serviceId, locale) {
    const href = `https://admin.devslab.kr/policies/v4/services/${serviceId}/privacy/${locale}`;
    pending[index].resolve(Response.json({
      schemaVersion: 1, serviceId, links: [{ slug: "privacy", label: "Privacy", locale, href }],
    }));
    return href;
  }
  const current = reply(2, "second", "en");
  await settle();
  reply(1, "first", "en");
  reply(0, "first", "ko");
  await settle();
  for (const host of [vue, svelte]) {
    assert.equal(host.children.length, 1);
    const link = host.querySelector(':scope > li > a[data-dds-policy-link="privacy"]');
    assert.equal(link.href, current);
    assert.equal(link.textContent, "Privacy");
    assert.equal(link.lang, "en");
    assert.equal(link.hreflang, "en");
    assert.ok(link.classList.contains("site-link--emphasis"));
  }
  state.locale = "ja";
  settings.set("locale", "ja");
  await settle();
  assert.equal(document.querySelectorAll("li").length, 0);
  assert.equal(pending[3].url, api + "second/links/ja");
  pending[3].resolve(new Response(null, { status: 503 }));
  await settle();
  assert.equal(document.querySelectorAll("li").length, 0);
  client.unmount();
  await unmount(component);
  document.documentElement.lang = "fr";
  await settle();
  assert.equal(pending.length, 4);
});

test("the browser adapter retains product links and removes only its own nodes on cleanup", async (t) => {
  const dom = new JSDOM('<html lang="ko"><body><ul><li><a href="/help">도움말</a></li></ul></body></html>');
  const list = dom.window.document.querySelector("ul");
  const { mountPolicyLinks } = await import("../packages/site-kit/src/core/policy-links.mjs");
  const restore = new Map();
  for (const key of ["window", "document", "MutationObserver"]) {
    restore.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
  }
  t.after(() => {
    for (const [key, descriptor] of restore) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    dom.window.close();
  });
  const origin = "https://admin.devslab.kr";
  const href = origin + "/policies/v4/services/web-demo/privacy/ko";
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(url, origin + "/api/public/policies/v4/services/web-demo/links/ko");
    return Response.json({ schemaVersion: 1, serviceId: "web-demo",
      links: [{ slug: "privacy", label: "<b>Privacy</b>", href, locale: "ko" }] });
  });
  const dispose = mountPolicyLinks(list, "web-demo");
  await settle();
  const links = [...list.querySelectorAll("a")];
  assert.equal(links.length, 2);
  assert.equal(links[1].textContent, "<b>Privacy</b>");
  assert.equal(links[1].childElementCount, 0);
  assert.equal(links[1].href, href);
  assert.equal(links[1].dataset.ddsPolicyLink, "privacy");
  dispose();
  assert.equal(list.textContent, "도움말");
  assert.equal(list.querySelector("a"), links[0]);
});
