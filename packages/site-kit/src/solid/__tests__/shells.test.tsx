import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, expect, it, vi } from "vitest";

import { MarketingShell, NotFoundLayout, RequestAccessForm, SiteFooter, SiteHeader, ThemeToggle } from "../index";
import { locale, messages } from "./fixtures";

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("renders an icon-only two-state theme action with an accessible name", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <ThemeToggle messages={messages} storageKey="test-theme" />, host);

  const toggle = host.querySelector<HTMLButtonElement>(".site-theme-toggle")!;
  expect(toggle.textContent).toBe("");
  expect(toggle.getAttribute("aria-label")).toBe("Theme: Dark");
  expect(toggle.querySelector("svg")?.getAttribute("data-icon")).toBe("site-moon");

  toggle.click();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(document.documentElement.dataset.themePreference).toBe("dark");
  expect(localStorage.getItem("test-theme")).toBe("dark");
  expect(toggle.getAttribute("aria-label")).toBe("Theme: Light");
  expect(toggle.querySelector("svg")?.getAttribute("data-icon")).toBe("site-sun");

  toggle.click();
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(document.documentElement.dataset.themePreference).toBe("light");
});

it("renders shared chrome and opens the mobile navigation", () => {
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <MarketingShell
    messages={messages}
    header={{ brand: { name: "VisionLinq", href: "/" }, navigation: [{ href: "/docs", label: "Docs" }], locale, messages }}
    footer={{ brand: { name: "VisionLinq", href: "/" }, links: [{ href: "/privacy", label: "Privacy" }], copyright: "2026 DevsLab", messages }}
  ><h1>Document intelligence</h1></MarketingShell>, host);
  const toggle = host.querySelector<HTMLButtonElement>(".site-menu-button")!;
  const navigation = host.querySelector<HTMLElement>("#site-navigation")!;
  const controls = host.querySelector<HTMLElement>(".site-header__controls")!;
  expect(navigation.contains(controls)).toBe(false);
  expect(controls.parentElement).toBe(navigation.parentElement);
  expect(controls.dataset.open).toBe("false");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  toggle.click();
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(controls.dataset.open).toBe("true");
  expect(host.querySelector("#main-content h1")?.textContent).toBe("Document intelligence");
});

const brand = { name: "Example", href: "/" };
const footer = { brand, messages, links: [{ href: "/about", label: "About" }], copyright: "© Example" };
const policyHref = (id: string, requested: string) =>
  `https://admin.devslab.kr/policies/v4/services/${id}/privacy/${requested}`;
function manifest(serviceId: string, requested: string, actual = requested) {
  return Response.json({ schemaVersion: 1, serviceId, links: [
    { slug: "privacy", href: policyHref(serviceId, requested), label: "Privacy " + serviceId, locale: actual },
  ] });
}

it("leaves standalone navigation unchanged and makes no requests without a policy service", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <>
    <SiteHeader brand={brand} messages={messages} navigation={footer.links} />
    <SiteFooter {...footer} />
  </>, host);
  await Promise.resolve();
  expect(request).not.toHaveBeenCalled();
  expect(host.querySelectorAll('a[href="/about"]')).toHaveLength(2);
});

it("loads only the footer by default, inheriting the header language without adding a language picker", async () => {
  const request = vi.fn(async () => manifest("demo", "en"));
  vi.stubGlobal("fetch", request);
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <MarketingShell messages={messages} policyServiceId="demo"
    header={{ brand, messages, navigation: footer.links, locale }} footer={footer}>
    <p>Content</p>
  </MarketingShell>, host);
  expect(host.querySelector(".site-footer__links")?.textContent).toBe("About© Example");
  await vi.waitFor(() => expect(host.querySelectorAll(".site-footer__links a")).toHaveLength(2));
  expect(request).toHaveBeenCalledWith("https://admin.devslab.kr/api/public/policies/v4/services/demo/links/en",
    expect.objectContaining({ credentials: "omit" }));
  expect(host.querySelector(".site-footer__langs")).toBeNull();
  expect(host.querySelector(".site-nav")?.textContent).toBe("About");
  expect(host.querySelector(".site-footer__links")?.textContent).toBe("AboutPrivacy demo© Example");
});

it("shares a pending read between surfaces and preserves a duplicate manual link's label and target", async () => {
  const request = vi.fn(async () => manifest("shared", "ja", "en"));
  vi.stubGlobal("fetch", request);
  const host = document.body.appendChild(document.createElement("div"));
  const manual = { href: policyHref("shared", "ja"), label: "Manual", external: true };
  dispose = render(() => <MarketingShell messages={messages} policyServiceId="shared"
    header={{ brand, messages, navigation: [manual], policyServiceId: "shared", locale: { ...locale, locale: "ja" } }}
    footer={footer}><p>Content</p></MarketingShell>, host);
  await vi.waitFor(() => expect(host.querySelector(".site-footer__links .site-link--emphasis")?.textContent).toBe("Privacy shared"));
  expect(request).toHaveBeenCalledTimes(1);
  const added = host.querySelector(".site-footer__links .site-link--emphasis")!;
  expect(added.getAttribute("lang")).toBe("en");
  expect(added.getAttribute("hreflang")).toBe("en");
  expect(host.querySelector(".site-nav")?.textContent).toBe("Manual");
  expect(host.querySelector(".site-nav a")?.getAttribute("target")).toBe("_blank");
  expect(host.querySelector(".site-nav a")?.hasAttribute("lang")).toBe(false);
});

it("drops late responses and clears previous policy links on service, document language and availability changes", async () => {
  const oldLang = document.documentElement.getAttribute("lang");
  let release!: (value: Response) => void;
  const request = vi.fn()
    .mockImplementationOnce(() => new Promise<Response>((resolve) => { release = resolve; }))
    .mockResolvedValueOnce(manifest("active", "en"))
    .mockResolvedValueOnce(manifest("active", "ko"))
    .mockRejectedValueOnce(new Error("offline"));
  vi.stubGlobal("fetch", request);
  const host = document.body.appendChild(document.createElement("div"));
  const [id, setId] = createSignal("previous");
  try {
    document.documentElement.lang = "en";
    dispose = render(() => <SiteHeader brand={brand} messages={messages} navigation={footer.links} policyServiceId={id()} />, host);
    setId("active");
    const current = () => host.querySelector(".site-nav .site-link--emphasis")?.getAttribute("href");
    await vi.waitFor(() => expect(current()).toBe(policyHref("active", "en")));
    release(manifest("previous", "en"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(current()).toBe(policyHref("active", "en"));
    document.documentElement.lang = "ko";
    await vi.waitFor(() => expect(current()).toBe(policyHref("active", "ko")));
    setId("unavailable");
    expect(current()).toBeUndefined();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.querySelector(".site-nav")?.textContent).toBe("About");
    expect(request).toHaveBeenCalledTimes(4);
  } finally {
    dispose?.();
    dispose = undefined;
    if (oldLang === null) document.documentElement.removeAttribute("lang");
    else document.documentElement.lang = oldLang;
  }
});

it("defaults main to the shell width and opts into a full-bleed main for section pages", () => {
  const shellProps = {
    messages,
    header: { brand: { name: "VisionLinq", href: "/" }, navigation: [], locale, messages },
    footer: { brand: { name: "VisionLinq", href: "/" }, links: [], copyright: "2026 DevsLab", messages },
  };

  const defaultHost = document.body.appendChild(document.createElement("div"));
  const disposeDefault = render(() => <MarketingShell {...shellProps}><p>Default</p></MarketingShell>, defaultHost);
  expect(defaultHost.querySelector("#main-content")?.className).toBe("site-main");
  disposeDefault();

  const bleedHost = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <MarketingShell {...shellProps} mainWidth="bleed"><p>Bleed</p></MarketingShell>, bleedHost);
  expect(bleedHost.querySelector("#main-content")?.classList.contains("site-main--bleed")).toBe(true);
});

it("submits request-access data once, keeps the button's name while sending and announces progress", async () => {
  let finish!: () => void;
  const submit = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <RequestAccessForm messages={{
    nameLabel: "Name", emailLabel: "Email", organizationLabel: "Organization", useCaseLabel: "Use case",
    submit: "Request access", submitting: "Submitting", success: "Received", error: "Try again",
  }} onSubmit={submit} />, host);
  const form = host.querySelector("form")!;
  const button = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const status = host.querySelector('[aria-live="polite"]')!;
  (host.querySelector('[name="name"]') as HTMLInputElement).value = "Ada";
  (host.querySelector('[name="email"]') as HTMLInputElement).value = "ada@example.com";
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
  // While sending, the loading Button hides its label but keeps its width and
  // name (D-043), so the label must not change; the status region says it.
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.textContent).toBe("Request access");
  expect(status.textContent).toBe("Submitting");
  finish();
  await Promise.resolve();
  await Promise.resolve();
  expect(submit).toHaveBeenCalledTimes(1);
  expect(button.getAttribute("aria-busy")).toBeNull();
  expect(button.textContent).toBe("Request access");
  expect(status.textContent).toBe("Received");
});

it("uses a crawlable home link on the not-found page", () => {
  const host = document.body.appendChild(document.createElement("div"));
  dispose = render(() => <NotFoundLayout messages={messages} homeHref="/" />, host);
  expect(host.querySelector<HTMLAnchorElement>('a[href="/"]')?.textContent).toBe("Back home");
});
