import { renderToString } from "solid-js/web";
import { expect, it, vi } from "vitest";

import { ConsentBanner, LocaleMenu, MarketingShell, SiteFooter } from "../index";
import { CONSENT_MESSAGES_KO, createConsentManager } from "../../core/consent.mjs";
import { LOCALE_FLAGS } from "../../core/flags.mjs";
import { defineLocaleRegistry } from "../../core/locales.mjs";
import { locale, messages } from "./fixtures";

const Fixture = () => <MarketingShell
    messages={messages}
    header={{ brand: { name: "VisionLinq", href: "/" }, navigation: [], locale, messages }}
    footer={{ brand: { name: "VisionLinq", href: "/" }, links: [], copyright: "2026 DevsLab", messages }}
  ><h1>Document intelligence</h1></MarketingShell>;

it("server-renders shared chrome", () => {
  const html = renderToString(() => <Fixture />);
  expect(html).toContain("VisionLinq");
  expect(html).toContain("Document intelligence");
  expect(html).toContain('id="main-content"');
});

it("renders identical initial chrome for policy-enabled sites without a server request", () => {
  const request = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no network"));
  try {
    const brand = { name: "Example", href: "/" }, links = [{ href: "/legal", label: "Legal" }];
    const shell = (enable: boolean) => renderToString(() => <MarketingShell
      messages={messages} {...(enable ? { policyServiceId: "demo" } : {})}
      header={{ brand, messages, navigation: links, locale, ...(enable ? { policyServiceId: "demo" } : {}) }}
      footer={{ brand, messages, links, copyright: "© Example" }}><p>Content</p></MarketingShell>);
    expect(shell(true)).toBe(shell(false));
    expect(request).not.toHaveBeenCalled();
  } finally {
    request.mockRestore();
  }
});

it("server-renders the flag variant as a working disclosure without JavaScript", () => {
  const html = renderToString(() => <LocaleMenu variant="flag" state={locale} messages={messages} />);
  expect(html).toContain("<details");
  expect(html).toContain('class="site-locale-flag__trigger"');
  expect((html.match(/class="site-locale-flag__option"/g) ?? []).length).toBe(14);
  expect(html).toContain('href="/ar"');
  expect(html).toContain('viewBox="0 0 640 480"');
  const koPath = LOCALE_FLAGS.ko.body.match(/d="[^"]{20,}"/)?.[0];
  if (!koPath) throw new Error("expected a d=\"…\" path fragment in LOCALE_FLAGS.ko.body");
  expect(html).toContain(koPath);
});

it("server-writes each flag body once, in a sprite the trigger and rows <use>", () => {
  // The server is the only place the artwork is written: hydration adopts
  // this markup, so the browser bundle can leave the ~115 KB of bodies out.
  // The current locale used to be inlined twice (trigger + its row); now it
  // is one <symbol> and two <use>s.
  const koLocale = { ...locale, locale: "ko" as const };
  const html = renderToString(() => <LocaleMenu variant="flag" state={koLocale} messages={messages} />);
  expect((html.match(/<svg[^>]*class="site-flag-sprite"/g) ?? []).length).toBe(1);
  expect((html.match(/<symbol /g) ?? []).length).toBe(14);
  const koPath = LOCALE_FLAGS.ko.body.match(/d="[^"]{20,}"/)?.[0]!;
  expect(html.split(koPath).length - 1).toBe(1);
  const koSymbol = html.match(/<symbol id="(site-flag-kr-[^"]+)"/)?.[1];
  expect(koSymbol).toBeDefined();
  expect((html.match(new RegExp(`<use href="#${koSymbol}"`, "g")) ?? []).length).toBe(2);
  // Every <use> resolves to a symbol in the sprite.
  const symbolIds = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
  const uses = [...html.matchAll(/<use href="#([^"]+)"/g)].map((m) => m[1]);
  expect(uses).toHaveLength(15);
  for (const id of uses) expect(symbolIds.has(id)).toBe(true);
});

it("marks the current option selected — a <select> has no value attribute", () => {
  // The bug this pins: `value={props.state.locale}` on the <select>.
  // In a browser Solid assigns the DOM property and it works; under SSR the
  // markup is a string, `value` is not a content attribute on <select>, the
  // browser ignores it and picks option[0]. Every visitor, in every
  // language, saw the first locale as their current one — and touching the
  // control switched them to it. Found on a deployed worker, not here.
  const html = renderToString(() => <LocaleMenu state={locale} messages={messages} />);
  // Solid stamps a data-hk between the tag name and our attributes, so the
  // assertion matches on the option carrying value="en", not on byte order.
  expect(html).toMatch(/<option[^>]*\svalue="en"[^>]*\sselected[^>]*>/);
  expect((html.match(/\sselected/g) ?? []).length).toBe(1);
  expect(html).not.toMatch(/<select[^>]*\svalue=/);
});

it("server-renders a product's own languages alongside the family's", () => {
  const registry = defineLocaleRegistry({
    extra: [{ code: "ta", language: "Tamil", nativeName: "தமிழ்", dir: "ltr", flagCountry: "in" }],
  });
  const html = renderToString(() => (
    <LocaleMenu variant="flag" state={locale} messages={messages} registry={registry} />
  ));
  expect((html.match(/class="site-locale-flag__option"/g) ?? []).length).toBe(15);
  expect(html).toContain("தமிழ்");
  expect(html).toContain('href="/ta"');
  // Tamil borrows India's vendored flag rather than shipping a second copy.
  const indiaPath = LOCALE_FLAGS.hi.body.match(/d="[^"]{20,}"/)?.[0];
  if (!indiaPath) throw new Error('expected a d="…" path fragment in LOCALE_FLAGS.hi.body');
  expect(html).toContain(indiaPath);
});

it("server-renders no consent bar — it comes in after mount, from the browser's own cookie (D-034)", () => {
  const controller = createConsentManager({ policyVersion: "2026-10-05", gtm: "GTM-AB12CD3", measurementIds: ["G-ABC123"] });
  const html = renderToString(() => <>
    <ConsentBanner controller={controller} messages={CONSENT_MESSAGES_KO} learnMoreHref="/privacy#analytics" privacyHref="/privacy" />
    <SiteFooter brand={{ name: "AskLinq", href: "/" }} links={[]} copyright="© DevsLab" messages={messages} consentSettings={{ controller, label: "쿠키 설정" }} />
  </>);
  expect(html).not.toContain("site-consent__");
  expect(html).not.toContain("googletagmanager");
  expect(html).toMatch(/<button[^>]*class="site-consent-trigger"[^>]*>쿠키 설정<\/button>/);
});
