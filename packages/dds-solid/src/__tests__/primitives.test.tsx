import { render } from "solid-js/web";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import {
  Button, Checkbox, Dialog, Field, Icon, IconButton, Radio, RadioGroup, Select, Switch,
  Tab, TabList, TabPanel, Tabs, ToastProvider, Tooltip, useToast,
} from "../index";
import { createStatusPill } from "../status-pill";
import { ConsoleShell, type ConsoleNavItem, type ConsoleShellProps } from "../console-shell";
import { LeftNav } from "../left-nav";

let dispose: (() => void) | undefined;
afterEach(() => { vi.useRealTimers(); dispose?.(); dispose = undefined; document.body.replaceChildren(); });

describe("native control behavior", () => {
  it("composes the tab root onto the consumer layout without an extra wrapper", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <Tabs defaultValue="a" unstyled asChild={attrs => <div {...attrs} class="consumer-layout" />}>
      <main><TabList><Tab value="a">A</Tab></TabList><TabPanel value="a">Page</TabPanel></main>
    </Tabs>, host);
    expect(host.children).toHaveLength(1);
    expect(host.firstElementChild?.className).toBe("consumer-layout");
    expect(host.querySelector(".consumer-layout > main")).not.toBeNull();
    expect(host.querySelector('[role="tab"]')?.getAttribute("aria-selected")).toBe("true");
  });
  it("supports manual tabs, consumer IDs and custom native triggers without changing selection on arrow focus", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const changed = vi.fn();
    const clicked = vi.fn();
    let custom!: HTMLButtonElement;
    dispose = render(() => <Tabs defaultValue="a" activationMode="manual" onValueChange={changed}
      tabId={value => `consumer-tab-${value}`} panelId={value => `consumer-panel-${value}`}>
      <TabList unstyled><Tab value="a" unstyled>A</Tab><Tab value="b" unstyled ref={custom} onClick={clicked}
        asChild={attrs => <button {...attrs} data-custom="true">B</button>} /></TabList>
      <TabPanel value="a" style="display:flex">First</TabPanel><TabPanel value="b" style={{ display: "grid" }}>Second</TabPanel>
    </Tabs>, host);
    const first = host.querySelector<HTMLButtonElement>('#consumer-tab-a')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await vi.waitFor(() => expect(document.activeElement).toBe(custom));
    expect(changed).not.toHaveBeenCalled();
    expect(first.getAttribute("aria-selected")).toBe("true");
    expect(host.querySelector<HTMLDivElement>('#consumer-panel-a')!.style.display).toBe("flex");
    expect(host.querySelector<HTMLDivElement>('#consumer-panel-b')!.style.display).toBe("none");
    expect(custom.id).toBe("consumer-tab-b");
    expect(custom.classList.contains("dds-tab")).toBe(false);
    expect(host.querySelector('[role="tablist"]')?.classList.contains("dds-tabs")).toBe(false);
    custom.click();
    await vi.waitFor(() => expect(changed).toHaveBeenCalledWith("b"));
    expect(custom.getAttribute("aria-controls")).toBe("consumer-panel-b");
    await vi.waitFor(() => expect(host.querySelector<HTMLDivElement>('#consumer-panel-a')!.style.display).toBe("none"));
    expect(host.querySelector<HTMLDivElement>('#consumer-panel-b')!.style.display).toBe("grid");
    expect(clicked).toHaveBeenCalledOnce();
  });
  it("preserves checkable consumer ARIA, focus handlers and click bubbling", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const clicked = vi.fn();
    const focused = vi.fn();
    dispose = render(() => <div onClick={clicked}><span id="custom-label">Custom</span><Checkbox label="Agree" aria-labelledby="custom-label" aria-invalid="true" onFocusIn={focused} /></div>, host);
    const input = host.querySelector("input")!;
    input.focus(); input.click();
    await Promise.resolve();
    expect(input.getAttribute("aria-labelledby")).toBe("custom-label");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(focused).toHaveBeenCalledOnce();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("keeps multiple toast providers independent with unique region IDs", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let one!: ReturnType<typeof useToast>;
    let two!: ReturnType<typeof useToast>;
    const One = () => { one = useToast(); return null; };
    const Two = () => { two = useToast(); return null; };
    dispose = render(() => <><ToastProvider defaultDuration={0}><One /></ToastProvider><ToastProvider defaultDuration={0}><Two /></ToastProvider></>, host);
    one.show({ message: "First" }); two.show({ message: "Second" });
    await Promise.resolve();
    const regions = [...host.querySelectorAll(".dds-toast-region")];
    expect(new Set(regions.map((region) => region.id)).size).toBe(2);
    one.clear();
    await Promise.resolve();
    expect(regions[0]?.textContent).toBe("");
    expect(regions[1]?.textContent).toContain("Second");
    expect(regions[0]?.getAttribute("aria-label")).toBe("");
  });

  it("preserves the legacy zero-argument tooltip trigger callbacks", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let focus!: () => void;
    let blur!: () => void;
    dispose = render(() => <Tooltip content="Legacy">{(trigger) => {
      focus = trigger.onFocus; blur = trigger.onBlur;
      return <button {...trigger}>Legacy trigger</button>;
    }}</Tooltip>, host);
    focus();
    await vi.waitFor(() => expect(host.querySelector('[role="tooltip"]:not([hidden])')?.textContent).toBe("Legacy"));
    blur();
    await vi.waitFor(() => expect(host.querySelector('[role="tooltip"]:not([hidden])')).toBeNull());
  });
  it("submits grouped radios and resets native checkable values", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <form>
      <Checkbox name="agree" label="Agree" defaultChecked />
      <Switch name="enabled" label="Enabled" defaultChecked />
      <RadioGroup name="choice" label="Choice" defaultValue="a" options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
    </form>, host);
    const form = host.querySelector("form")!;
    const checkboxes = [...form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    checkboxes.forEach((input) => input.click());
    form.querySelector<HTMLInputElement>('input[value="b"]')!.click();
    await vi.waitFor(() => expect(new FormData(form).get("choice")).toBe("b"));
    expect(new FormData(form).has("agree")).toBe(false);
    form.reset();
    await vi.waitFor(() => expect(checkboxes.every((input) => input.checked)).toBe(true));
    await vi.waitFor(() => expect(new FormData(form).get("choice")).toBe("a"));
  });
  it("renders loading Button with native disabled semantics and its name", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const click = vi.fn();
    dispose = render(() => <Button loading onClick={click}><svg aria-hidden="true" />Save</Button>, host);
    const button = host.querySelector("button")!;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    // The label stays in the button while loading (it is only not painted,
    // D-043), so the name does not change and the spinner adds nothing to it.
    expect(button).toHaveAccessibleName("Save");
    button.click();
    expect(click).not.toHaveBeenCalled();
  });

  it("supports controlled checkbox state", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let value = false;
    dispose = render(() => {
      const [checked, setChecked] = createSignal(false);
      return <Checkbox label="Agree" checked={checked()} onCheckedChange={(next) => { value = next; setChecked(next); }} />;
    }, host);
    const checkbox = host.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    checkbox.click();
    await Promise.resolve();
    expect(value).toBe(true);
    expect(checkbox.checked).toBe(true);
  });

  it("renders IconButton, Field, Select, and Icon native accessibility contracts", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <>
      <IconButton aria-label="Open settings"><Icon name="tool" /></IconButton>
      <Field id="country" label="Country" helpText="Choose one" error="Required" required>{(control) => (
        <Select {...control}><option>Korea</option></Select>
      )}</Field>
    </>, host);
    expect(host.querySelector("button")?.getAttribute("aria-label")).toBe("Open settings");
    expect(host.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    const select = host.querySelector("select")!;
    expect(select.id).toBe("country");
    expect(host.querySelector("label")?.control).toBe(select);
    expect(select.getAttribute("aria-invalid")).toBe("true");
    const descriptions = select.getAttribute("aria-describedby")!.split(" ");
    expect(descriptions.map(id => document.getElementById(id)?.textContent)).toEqual(["Choose one", "Required"]);
  });

  for (const [name, Control] of [["Checkbox", Checkbox], ["Radio", Radio], ["Switch", Switch]] as const) {
    it(`${name} supports controlled and uncontrolled state`, async () => {
      const host = document.body.appendChild(document.createElement("div"));
      let controlled = () => false;
      dispose = render(() => {
        const [value, setValue] = createSignal(false);
        controlled = value;
        return <>
          <Control label={`${name} uncontrolled`} defaultChecked />
          <Control label={`${name} controlled`} checked={value()} onCheckedChange={setValue} />
        </>;
      }, host);
      const inputs = [...host.querySelectorAll<HTMLInputElement>("input")];
      expect(inputs[0]?.checked).toBe(true);
      inputs[1]?.click();
      await Promise.resolve();
      expect(controlled()).toBe(true);
      expect(inputs[1]?.checked).toBe(true);
    });
  }

  it("Tooltip supports controlled and uncontrolled state", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let controlled = () => false;
    dispose = render(() => {
      const [open, setOpen] = createSignal(false);
      controlled = open;
      return <>
        <Tooltip content="Uncontrolled help">{(trigger) => <button {...trigger}>One</button>}</Tooltip>
        <Tooltip content="Controlled help" open={open()} onOpenChange={setOpen}>{(trigger) => <button {...trigger}>Two</button>}</Tooltip>
      </>;
    }, host);
    const buttons = [...host.querySelectorAll("button")];
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    buttons[0]?.focus();
    buttons[1]?.focus();
    await vi.waitFor(() => expect(controlled()).toBe(true));
    await vi.waitFor(() => expect(host.querySelectorAll('[role="tooltip"]:not([hidden])')).toHaveLength(1));
    const visibleTooltips = host.querySelectorAll('[role="tooltip"]:not([hidden])');
    expect(visibleTooltips).toHaveLength(1);
    expect(visibleTooltips[0]?.textContent).toBe("Controlled help");
    expect(controlled()).toBe(true);
  });

  it("ToastProvider uses a localized dismiss label and clears timer lifecycle", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
    let api!: ReturnType<typeof useToast>;
    const Capture = () => { api = useToast(); return null; };
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <ToastProvider dismissLabel="Cerrar notificación" defaultDuration={1000}><Capture /></ToastProvider>, host);
    api.show({ message: "Guardado" });
    await vi.advanceTimersByTimeAsync(0);
    expect(host.querySelector("button")?.getAttribute("aria-label")).toBe("Cerrar notificación");
    await vi.advanceTimersByTimeAsync(1100);
    expect(host.querySelector('[role="status"]')).toBeNull();
  });

  it("pauses toast expiry while the user is reading it", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
    let api!: ReturnType<typeof useToast>;
    const Capture = () => { api = useToast(); return null; };
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <ToastProvider defaultDuration={1000}><Capture /></ToastProvider>, host);
    api.show({ message: "Read this" });
    await vi.advanceTimersByTimeAsync(100);
    host.querySelector(".dds-toast-region")!.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(2000);
    expect(host.querySelector('[role="status"]')?.textContent).toContain("Read this");
    host.querySelector(".dds-toast-region")!.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(host.querySelector('[role="status"]')).toBeNull();
  });
});

describe("async toast behavior", () => {
  function mountToast(defaultDuration = 1000) {
    let api!: ReturnType<typeof useToast>;
    const Capture = () => { api = useToast(); return null; };
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <form onSubmit={event => event.preventDefault()}><ToastProvider defaultDuration={defaultDuration} dismissLabel="닫기"><Capture /></ToastProvider></form>, host);
    return { api, host };
  }
  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
  }
  it("keeps loading persistent then updates the same toast into an expiring success", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
    const { api, host } = mountToast();
    const id = api.loading({ message: "저장 중" });
    await vi.advanceTimersByTimeAsync(0);
    const toast = host.querySelector<HTMLElement>('[role="status"]')!;
    expect(toast).toHaveTextContent("저장 중");
    expect(toast.querySelector('.dds-spinner')).toHaveAttribute("aria-hidden", "true");
    await vi.advanceTimersByTimeAsync(5000);
    expect(toast).toBeInTheDocument();
    api.update(id, { message: "저장됨", tone: "success" });
    await vi.advanceTimersByTimeAsync(0);
    expect(host.querySelector('[role="status"]')).toBe(toast);
    expect(toast).toHaveTextContent("저장됨");
    expect(toast.querySelector('.dds-spinner')).toBeNull();
    await vi.advanceTimersByTimeAsync(1100);
    expect(host.querySelector('[role="status"]')).toBeNull();
    api.update(id, { message: "늦은 수정" });
    api.update("missing", { message: "없는 알림" });
    await vi.advanceTimersByTimeAsync(0);
    expect(host.querySelector('[role="status"]')).toBeNull();
  });
  it("merges updates, resets optional fields, and runs an action once after removal without submitting", async () => {
    const { api, host } = mountToast(0);
    let calls = 0;
    let submitted = 0;
    host.querySelector("form")!.addEventListener("submit", () => submitted++);
    const id = api.show({ message: "작업 실패", tone: "danger", action: { label: "재시도", onClick: () => {
      calls++;
      expect(host.querySelector('[role="alert"]')).toBeNull();
    } } });
    await vi.waitFor(() => expect(host.querySelector('[role="alert"]')).not.toBeNull());
    api.update(id, { message: "다시 시도 가능" });
    await vi.waitFor(() => expect(host.querySelector('[role="alert"]')).toHaveTextContent("다시 시도 가능"));
    const stale = host.querySelector<HTMLButtonElement>('[data-part="action-trigger"]')!;
    expect(stale).toHaveAccessibleName("재시도");
    expect(stale.type).toBe("button");
    api.update(id, { action: null, tone: undefined });
    await vi.waitFor(() => expect(host.querySelector('[data-part="action-trigger"]')).toBeNull());
    expect(host.querySelector('[role="status"]')).toHaveTextContent("다시 시도 가능");
    stale.click();
    expect(calls).toBe(0);
    api.update(id, { action: { label: "재시도", onClick: () => {
      calls++;
      expect(host.querySelector('[role="status"]')).toBeNull();
    } } });
    await vi.waitFor(() => expect(host.querySelector('[data-part="action-trigger"]')).not.toBeNull());
    const action = host.querySelector<HTMLButtonElement>('[data-part="action-trigger"]')!;
    action.click(); action.click();
    await Promise.resolve();
    expect(calls).toBe(1);
    expect(submitted).toBe(0);
    expect(host.querySelector('[role="status"]')).toBeNull();
  });
  it("returns an awaitable promise with one stable ID and the original result", async () => {
    const { api, host } = mountToast(0);
    const operation = deferred<number>();
    let starts = 0;
    const task = api.promise(() => { starts++; return operation.promise; }, {
      loading: { message: "저장 중" },
      success: value => ({ message: `${value}개 저장됨` }),
      error: { message: "실패" },
    });
    expect(typeof task.id).toBe("string");
    expect(Object.getOwnPropertyDescriptor(task, "id")?.writable).toBe(false);
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toHaveTextContent("저장 중"));
    const toast = host.querySelector('[role="status"]');
    operation.resolve(3);
    await expect(task).resolves.toBe(3);
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toHaveTextContent("3개 저장됨"));
    expect(host.querySelector('[role="status"]')).toBe(toast);
    expect(starts).toBe(1);
    api.dismiss(task.id);
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toBeNull());
  });
  it("preserves rejection identity including a synchronous once-only factory throw", async () => {
    const { api, host } = mountToast(0);
    const failure = new Error("original");
    let starts = 0;
    const task = api.promise(() => { starts++; throw failure; }, {
      loading: { message: "진행 중" }, success: { message: "완료" },
      error: error => ({ message: error === failure ? "원래 오류" : "다른 오류" }),
    });
    await expect(task).rejects.toBe(failure);
    await vi.waitFor(() => expect(host.querySelector('[role="alert"]')).toHaveTextContent("원래 오류"));
    expect(starts).toBe(1);
  });
  it.each(["update", "dismiss", "clear", "close", "action", "dispose"] as const)("does not settle a superseded promise toast after %s", async method => {
    const { api, host } = mountToast(0);
    const operation = deferred<string>();
    let terminalCalls = 0;
    const task = api.promise(operation.promise, {
      loading: { message: "진행 중", action: { label: "취소", onClick: () => {} } },
      success: () => { terminalCalls++; return { message: "늦은 완료" }; },
      error: () => { terminalCalls++; return { message: "늦은 오류" }; },
    });
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toHaveTextContent("진행 중"));
    if (method === "update") api.update(task.id, { message: "수동 상태", tone: "info" });
    if (method === "dismiss") api.dismiss(task.id);
    if (method === "clear") api.clear();
    if (method === "close") host.querySelector<HTMLButtonElement>('[data-part="close-trigger"]')!.click();
    if (method === "action") host.querySelector<HTMLButtonElement>('[data-part="action-trigger"]')!.click();
    if (method === "dispose") { dispose?.(); dispose = undefined; }
    operation.resolve("result");
    await expect(task).resolves.toBe("result");
    expect(terminalCalls).toBe(0);
    expect(host).not.toHaveTextContent("늦은 완료");
    if (method === "update") expect(host).toHaveTextContent("수동 상태");
    else await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toBeNull());
  });
  it("does not run terminal factories or recreate notifications through a disposed API", async () => {
    const { api, host } = mountToast(0);
    dispose?.(); dispose = undefined;
    let terminalCalls = 0;
    api.show({ message: "늦은 알림" });
    api.loading({ message: "늦은 진행" });
    const task = api.promise(Promise.reject("failure"), {
      loading: { message: "진행 중" }, success: () => { terminalCalls++; return { message: "완료" }; },
      error: () => { terminalCalls++; return { message: "실패" }; },
    });
    await expect(task).rejects.toBe("failure");
    api.update(task.id, { message: "늦은 수정" });
    expect(terminalCalls).toBe(0);
    expect(host.textContent).toBe("");
  });
  it.each(["resolve", "reject"] as const)("preserves the operation outcome when its %s message factory throws", async outcome => {
    const { api, host } = mountToast(0);
    const operation = deferred<string>();
    const task = api.promise(operation.promise, {
      loading: { message: "진행 중" },
      success: () => { throw new Error("presentation"); },
      error: () => { throw new Error("presentation"); },
    });
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).not.toBeNull());
    if (outcome === "resolve") { operation.resolve("original"); await expect(task).resolves.toBe("original"); }
    else { operation.reject("original"); await expect(task).rejects.toBe("original"); }
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).toBeNull());
  });
  it("honors a manual update made inside the terminal factory", async () => {
    const { api, host } = mountToast(0);
    const operation = deferred<string>();
    const task = api.promise(operation.promise, {
      loading: { message: "진행 중" },
      success: () => { api.update(task.id, { message: "수동 완료", tone: "info" }); return { message: "덮어쓰면 안 됨" }; },
      error: { message: "실패" },
    });
    await vi.waitFor(() => expect(host.querySelector('[role="status"]')).not.toBeNull());
    operation.resolve("original");
    await expect(task).resolves.toBe("original");
    expect(host).toHaveTextContent("수동 완료");
    expect(host).not.toHaveTextContent("덮어쓰면 안 됨");
  });
});

describe("keyboard lifecycle", () => {
  it("keeps an authorized external retry region in the dialog focus and accessibility scope", async () => {
    const rectangles = vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(() => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList);
    const background = document.body.appendChild(document.createElement("div"));
    background.textContent = "Background";
    const opener = background.appendChild(document.createElement("button")); opener.textContent = "Open"; opener.focus();
    const region = document.body.appendChild(document.createElement("div"));
    const retry = region.appendChild(document.createElement("button")); retry.textContent = "Retry";
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <Dialog defaultOpen title="Retry task" additionalFocusContainers={() => [region]}><button>First</button><button>Last</button></Dialog>, host);
    const buttons = [...host.querySelectorAll<HTMLButtonElement>("button")];
    await vi.waitFor(() => expect(document.activeElement).toBe(buttons[0]));
    await vi.waitFor(() => expect(background.getAttribute("aria-hidden")).toBe("true"));
    expect(region.closest('[aria-hidden="true"]')).toBeNull();
    buttons[1]!.focus(); buttons[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    expect(document.activeElement).toBe(retry);
    retry.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true }));
    expect(document.activeElement).toBe(retry);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
    expect(background.getAttribute("aria-hidden")).toBeNull();
    rectangles.mockRestore();
  });

  it("supports a portalled custom dialog frame, focus targets and cancellable Escape", async () => {
    const rectangles = vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(() => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList);
    const host = document.body.appendChild(document.createElement("div"));
    const destination = document.body.appendChild(document.createElement("div"));
    const final = document.body.appendChild(document.createElement("button")); final.textContent = "Fallback";
    let initial!: HTMLInputElement;
    const escape = vi.fn((event: KeyboardEvent) => event.preventDefault());
    dispose = render(() => <Dialog defaultOpen title="Custom task" role="alertdialog" portal portalMount={destination}
      initialFocus={() => initial} finalFocus={() => final} onEscapeKeyDown={escape}
      unstyled class="custom-panel" overlayClass="custom-overlay" titleClass="custom-title"
      frame={(parts) => <><header>{parts.title}</header><main>{parts.children}</main></>}>
      <button>Earlier button</button><input ref={initial} aria-label="First field" />
    </Dialog>, host);
    await vi.waitFor(() => expect(document.activeElement).toBe(initial));
    expect(host.querySelector('[role="alertdialog"]')).toBeNull();
    expect(destination.querySelector('.custom-panel[role="alertdialog"]')).not.toBeNull();
    expect(destination.querySelector("header .custom-title")?.textContent).toBe("Custom task");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await vi.waitFor(() => expect(escape).toHaveBeenCalledTimes(1));
    expect(destination.querySelector('[role="alertdialog"]')).not.toBeNull();
    dispose?.(); dispose = undefined;
    await vi.waitFor(() => expect(document.activeElement).toBe(final));
    rectangles.mockRestore();
  });
  it("inherits RTL tab direction without requiring an Ark provider", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.dir = "rtl";
    dispose = render(() => <Tabs defaultValue="one"><TabList><Tab value="one">One</Tab><Tab value="two">Two</Tab><Tab value="three">Three</Tab></TabList><TabPanel value="one">First</TabPanel><TabPanel value="two">Second</TabPanel><TabPanel value="three">Third</TabPanel></Tabs>, host);
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await vi.waitFor(() => expect(tabs[1]!.getAttribute("aria-selected")).toBe("true"));
  });
  it("does not let ToastProvider steal focus from application keys", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <ToastProvider><input aria-label="Typing" /></ToastProvider>, host);
    const input = host.querySelector("input")!;
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    expect(document.activeElement).toBe(input);
  });
  it("skips tabs disabled after mount and preserves inactive panel instances", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let disable!: () => void;
    let mounts = 0;
    const Page = () => { mounts++; return <input value="retained" />; };
    dispose = render(() => {
      const [disabled, setDisabled] = createSignal(false);
      disable = () => setDisabled(true);
      return <Tabs defaultValue="one"><TabList><Tab value="one">One</Tab><Tab value="two" disabled={disabled()}>Two</Tab><Tab value="three">Three</Tab></TabList><TabPanel value="one"><Page /></TabPanel><TabPanel value="three">Third</TabPanel></Tabs>;
    }, host);
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const input = host.querySelector("input");
    disable();
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await vi.waitFor(() => expect(document.activeElement).toBe(tabs[2]));
    await vi.waitFor(() => expect(tabs[2]!.getAttribute("aria-selected")).toBe("true"));
    tabs[0]!.click();
    expect(host.querySelector("input")).toBe(input);
    expect(mounts).toBe(1);
  });
  it("puts a labelled close button in the corner only when closeLabel is set", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    let opened = () => true;
    dispose = render(() => {
      const [isOpen, setOpen] = createSignal(true);
      opened = isOpen;
      return <>
        <Dialog defaultOpen title="No close"><button>Inside</button></Dialog>
        <Dialog open={isOpen()} onOpenChange={setOpen} title="Confirm" closeLabel="Close"><button>Inside</button></Dialog>
      </>;
    }, host);
    await Promise.resolve();
    const buttons = [...document.querySelectorAll<HTMLButtonElement>(".dds-dialog__close")];
    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.getAttribute("aria-label")).toBe("Close");
    buttons[0]!.click();
    await Promise.resolve();
    expect(opened()).toBe(false);
  });
  it("closes Dialog on Escape and returns focus", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const opener = document.body.appendChild(document.createElement("button"));
    opener.focus();
    let opened = () => true;
    dispose = render(() => {
      const [isOpen, setOpen] = createSignal(true);
      opened = isOpen;
      return <Dialog open={isOpen()} onOpenChange={setOpen} title="Confirm"><button>Inside</button></Dialog>;
    }, host);
    await Promise.resolve();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await Promise.resolve();
    expect(opened()).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("Dialog completes the focus trap cycle and returns focus during lifecycle cleanup", async () => {
    // jsdom has no layout. Supply visible rectangles for the trap's tabbable scan.
    const rectangles = vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(() => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList);
    const host = document.body.appendChild(document.createElement("div"));
    const opener = document.body.appendChild(document.createElement("button"));
    opener.focus();
    dispose = render(() => <Dialog defaultOpen title="Cycle"><button>First</button><button>Last</button></Dialog>, host);
    const buttons = [...host.querySelectorAll<HTMLButtonElement>("button")];
    await vi.waitFor(() => expect(document.activeElement).toBe(buttons[0]));
    buttons[1]?.focus();
    buttons[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
    rectangles.mockRestore();
  });

  it("moves Tabs with arrow keys and exposes linked panels", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <Tabs defaultValue="one"><TabList><Tab value="one">One</Tab><Tab value="two">Two</Tab></TabList><TabPanel value="one">First</TabPanel><TabPanel value="two">Second</TabPanel></Tabs>, host);
    const tabs = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await vi.waitFor(() => expect(tabs[1]!.getAttribute("aria-selected")).toBe("true"));
    await vi.waitFor(() => expect(host.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')?.textContent).toBe("Second"));
    tabs[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await vi.waitFor(() => expect(tabs[0]).toBe(document.activeElement));
    tabs[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await vi.waitFor(() => expect(tabs[1]).toBe(document.activeElement));
  });
});

it("keeps native section dialog presence and ordinary Ark dismissal", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const [open, setOpen] = createSignal(false);
  dispose = render(() => <>
    <button onClick={() => setOpen(true)}>Open section</button>
    <Dialog contentAs="section" open={open()} onOpenChange={setOpen} title="Native task"><button>Action</button></Dialog>
  </>, host);
  host.querySelector<HTMLButtonElement>("button")!.click();
  await vi.waitFor(() => expect(host.querySelector('section[role="dialog"]')?.getAttribute("aria-labelledby")).toBeTruthy());
  await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
  host.querySelector('section[role="dialog"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await vi.waitFor(() => expect(host.querySelector('[role="dialog"]')).toBeNull());
  expect(open()).toBe(false);
});

describe("createStatusPill", () => {
  const pill = createStatusPill({
    tones: { key: { active: "success", revoked: "danger" }, role: { owner: "brand" } },
    label: (_domain, value) => (value === "active" ? "Active" : value === "owner" ? "Owner" : undefined),
    openDomains: ["role"],
  });

  it("renders the tone and the injected label", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => pill({ domain: "key", value: "active", locale: "en" }), host);
    const node = host.querySelector("span");
    expect(node?.className).toContain("dds-badge--success");
    expect(node?.getAttribute("data-status")).toBe("key.active");
    expect(node?.getAttribute("data-tone")).toBe("success");
    expect(node?.textContent).toBe("Active");
  });

  it("throws for an unknown value in a closed domain", () => {
    const host = document.body.appendChild(document.createElement("div"));
    expect(() => render(() => pill({ domain: "key", value: "mystery", locale: "en" }), host)).toThrow();
  });

  it("renders raw text for an unknown value in an open domain", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => pill({ domain: "role", value: "project.viewer", locale: "en" }), host);
    expect(host.querySelector("code")?.textContent).toBe("project.viewer");
  });
});

describe("ConsoleShell", () => {
  const nav = [{ label: "Build", items: [
    { id: "projects", href: "/dashboard/projects", label: "Projects" },
    { id: "jobs", href: "/dashboard/jobs", label: "Jobs", badge: 3 },
  ] }];
  const labels = { skip: "Skip to content", menuOpen: "Open menu", menuClose: "Close menu", nav: "Dashboard navigation", badge: "{count} pending" };
  it("composes standalone navigation into a shell without duplicating menus", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const navigate = vi.fn();
    dispose = render(() => <ConsoleShell surface="dashboard" activePath="/dashboard/jobs"
      brand={{ href: "/dashboard", name: "VisionLinq", mark: "/mark.svg" }} labels={labels} header={{ title: "Jobs" }}
      navigation={<LeftNav surface="custom" activePath="/dashboard/jobs" nav={nav} labels={labels} onNavigate={navigate} />}>
      <p>body</p>
    </ConsoleShell>, host);
    expect(host.querySelectorAll("nav")).toHaveLength(1);
    const jobs = host.querySelector<HTMLAnchorElement>('[data-nav="custom.jobs"]')!;
    expect(jobs).toHaveAttribute("aria-current", "page");
    jobs.addEventListener("click", event => event.preventDefault());
    jobs.click();
    expect(navigate).toHaveBeenCalledOnce();
  });
  const shell = () => (
    <ConsoleShell
      surface="dashboard" activePath="/dashboard/jobs"
      brand={{ href: "/dashboard", name: "VisionLinq", mark: "/brand/mark.svg" }}
      nav={nav} labels={labels} header={{ title: "Jobs" }} foot={<button>Sign out</button>}
    >
      <p data-body>body</p>
    </ConsoleShell>
  );

  const renderGroups = (overrides: Partial<ConsoleShellProps> = {}) => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => <ConsoleShell surface="dashboard" activePath="/dashboard/jobs/42"
      brand={{ href: "/dashboard", name: "VisionLinq", mark: "/brand/mark.svg" }}
      nav={[
        { id: "build", label: "Build", collapsible: true, items: nav[0]!.items },
        { label: "Manage", collapsible: true, items: [{ id: "team", href: "/dashboard/team", label: "Team", icon: <svg aria-label="Decorative team" /> }] },
        { label: "Legacy", items: [{ id: "help", href: "/help", label: "Help" }] },
      ]} labels={labels} header={{ title: "Jobs" }} {...overrides}><p>body</p></ConsoleShell>, host);
    return host;
  };

  it("defaults to the active collapsible group and toggles uncontrolled groups with stable fallback keys", () => {
    const changed = vi.fn();
    const host = renderGroups({ onExpandedGroupsChange: changed });
    const buttons = host.querySelectorAll<HTMLButtonElement>("h2 button");
    expect(buttons).toHaveLength(2);
    const buildList = document.getElementById(buttons[0]!.getAttribute("aria-controls")!)!;
    const manageList = document.getElementById(buttons[1]!.getAttribute("aria-controls")!)!;
    expect(buttons[0]!).toHaveAttribute("aria-expanded", "true");
    expect(buildList).not.toHaveAttribute("hidden");
    expect(manageList).toHaveAttribute("hidden");
    expect(host.querySelector('a[href="/help"]')!.closest("ul")).not.toHaveAttribute("hidden");
    buttons[1]!.click();
    expect(changed).toHaveBeenLastCalledWith(["build", "group-1"]);
    expect(manageList).not.toHaveAttribute("hidden");
    buttons[0]!.click();
    expect(changed).toHaveBeenLastCalledWith(["group-1"]);
    expect(buildList).toHaveAttribute("hidden");
    expect(buttons[0]!.type).toBe("button");
    buttons[0]!.focus();
    expect(document.activeElement).toBe(buttons[0]!);
  });

  it("honors an explicitly empty default and renders decorative icons without replacing the label", () => {
    const host = renderGroups({ defaultExpandedGroups: [] });
    expect([...host.querySelectorAll("h2 button")].every(button => button.getAttribute("aria-expanded") === "false")).toBe(true);
    const team = host.querySelector('a[href="/dashboard/team"]')!;
    expect(team).toHaveTextContent("Team");
    expect(team.querySelector("svg")!.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves controlled expansion to the caller and reacts to updates", () => {
    const [expanded, setExpanded] = createSignal<readonly string[]>([]);
    const changed = vi.fn();
    const overrides = { get expandedGroups() { return expanded(); }, onExpandedGroupsChange: changed };
    const host = renderGroups(overrides);
    const build = host.querySelector<HTMLButtonElement>("h2 button")!;
    build.click();
    expect(changed).toHaveBeenLastCalledWith(["build"]);
    expect(build).toHaveAttribute("aria-expanded", "false");
    setExpanded(["build"]);
    expect(build).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps legacy groups open without disclosure buttons", () => {
    const host = renderGroups({ nav, expandedGroups: [] });
    expect(host.querySelector("h2 button")).toBeNull();
    expect(host.querySelector("nav ul")).not.toHaveAttribute("hidden");
  });

  it("marks the active item by exact match on an index route and by prefix elsewhere", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(shell, host);
    const active = host.querySelector('[aria-current="page"]');
    expect(active?.getAttribute("data-nav")).toBe("dashboard.jobs");
  });

  it("renders the badge with the injected label and no words of its own", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(shell, host);
    const badge = host.querySelector(".dds-console-rail__badge");
    expect(badge?.textContent).toBe("3");
    expect(badge?.getAttribute("aria-label")).toBe("3 pending");
  });

  it("opens and closes the drawer", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(shell, host);
    const toggle = host.querySelector('[data-action="toggle-rail"]') as HTMLButtonElement;
    toggle.click();
    expect(host.querySelector(".dds-console-rail")?.getAttribute("data-open")).toBe("true");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(host.querySelector(".dds-console-rail")?.getAttribute("data-open")).toBe("false");
  });

  it("renders the foot slot and the children", () => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(shell, host);
    expect(host.querySelector(".dds-console-rail__foot button")?.textContent).toBe("Sign out");
    expect(host.querySelector("[data-body]")).not.toBeNull();
  });

  // isActive's two real behaviors, each pinned separately so deleting either
  // branch in `isActive` (packages/dds-solid/src/console-shell.tsx) fails a
  // test: the previous "exact match on an index route and by prefix
  // elsewhere" test used an activePath/href pair that never exercised a
  // one-segment index href or a path deeper than its href, so both branches
  // were dead weight as far as coverage was concerned.
  const render1 = (activePath: string, items: ConsoleNavItem[]) => {
    const host = document.body.appendChild(document.createElement("div"));
    dispose = render(() => (
      <ConsoleShell
        surface="dashboard" activePath={activePath}
        brand={{ href: "/dashboard", name: "VisionLinq", mark: "/brand/mark.svg" }}
        nav={[{ label: "Build", items }]} labels={labels} header={{ title: "Jobs" }}
      >
        <p data-body>body</p>
      </ConsoleShell>
    ), host);
    return host;
  };

  it("matches a one-segment index href only by exact path", () => {
    const items = [{ id: "home", href: "/dashboard", label: "Home" }];
    const exact = render1("/dashboard", items);
    expect(exact.querySelector('[aria-current="page"]')).not.toBeNull();
  });

  it("does not match a one-segment index href by prefix on a deeper activePath", () => {
    const items = [{ id: "home", href: "/dashboard", label: "Home" }];
    const deeper = render1("/dashboard/jobs", items);
    expect(deeper.querySelector('[aria-current="page"]')).toBeNull();
  });

  it("matches a multi-segment href by prefix when activePath goes deeper still", () => {
    const items = [{ id: "jobs", href: "/dashboard/jobs", label: "Jobs" }];
    const host = render1("/dashboard/jobs/42", items);
    expect(host.querySelector('[aria-current="page"]')).not.toBeNull();
  });

  it("lets an explicit active override win over an otherwise-matching href", () => {
    const items = [{ id: "jobs", href: "/dashboard/jobs", label: "Jobs", active: false }];
    const host = render1("/dashboard/jobs", items);
    expect(host.querySelector('[aria-current="page"]')).toBeNull();
  });
});
