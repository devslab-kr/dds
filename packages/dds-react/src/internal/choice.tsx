import { Combobox as C, createListCollection } from "@ark-ui/react/combobox";
import { Select as S } from "@ark-ui/react/select";
import { Portal } from "@ark-ui/react/portal";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import {
  choiceMessages,
  choiceWarningsEnabled,
  validateOptions,
  type ChoiceOption,
  type ComboboxProps,
} from "../choice-types";

/**
 * Options for DDS components built on Choice (TimePicker). They are not part
 * of the public Combobox/SelectPicker props; every default keeps the existing
 * Combobox and SelectPicker behavior. Mirrors the Solid Choice internals.
 */
export interface ChoiceInternals {
  searchable: boolean;
  /** Replaces the default case-insensitive label substring filter. */
  matchItem?: (item: ChoiceOption, query: string) => boolean;
  /** On blur, the value the typed text stands for, "" to clear, or null to restore the label. */
  commitDraft?: (text: string) => string | null;
  /** Content of the searchable trigger button (default "⌄"). */
  triggerContent?: ReactNode;
  rootClass?: string;
  invalid?: boolean;
  /** Highlight the first match while typing so Enter picks it. */
  autoHighlight?: boolean;
  /** Scroll the selected option to the middle of the list when it opens. */
  centerSelected?: boolean;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  /** Called before a native form reset restores the value. */
  onFormReset?: () => void;
  /** Observes every change of the uncontrolled input text, including restores. */
  onDraftChange?: (text: string) => void;
}

function ChoiceIcon({ icon, label }: { icon: NonNullable<ChoiceOption["icon"]>; label: string }) {
  return (
    <span className="dds-choice-icon" aria-hidden="true">
      {Array.from(icon.fallback?.trim() || label.trim())[0]}
      {icon.src ? (
        <img
          key={icon.src}
          src={icon.src}
          referrerPolicy="no-referrer"
          alt=""
          draggable={false}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      ) : null}
    </span>
  );
}

export function Choice(props: ComboboxProps & ChoiceInternals) {
  validateOptions(props.items);
  const [internal, setInternal] = useState(props.defaultValue ?? "");
  const value = props.value ?? internal;
  const selected =
    props.items.find((item) => item.value === value) ??
    (props.selectedOption?.value === value ? props.selectedOption : undefined);
  const label = selected?.label ?? value;
  const [draft, setDraft] = useState(props.defaultInputValue ?? label);
  const inputValue = props.inputValue ?? draft;
  const changeDraft = (next: string) => {
    setDraft(next);
    props.onDraftChange?.(next);
  };
  const [open, setOpen] = useState(false),
    [highlight, setHighlight] = useState<string | null>(null);
  const visibleRef = useRef<HTMLInputElement | HTMLButtonElement>(null),
    validationRef = useRef<HTMLInputElement>(null),
    scrollRef = useRef<HTMLDivElement>(null);
  const [portalMount, setPortalMount] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const control = visibleRef.current;
    if (control) {
      // Modal isolation hides body siblings. Keep nested choices in the modal's
      // DOM subtree so their options remain available to assistive technology.
      setPortalMount(
        control.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ??
          control.ownerDocument.body,
      );
    }
  }, []);
  // Text the blur already committed; Ark may still report that keystroke afterwards.
  const consumedOnBlur = useRef<string | null>(null);
  const composing = useRef(false),
    previousSelection = useRef({ value, label });
  const pendingRestore = useRef<{ from: string; to: string } | null>(null);
  const resolveLabel = (id: string) =>
    props.items.find((item) => item.value === id)?.label ??
    (props.selectedOption?.value === id ? props.selectedOption.label : id);
  const messages = { ...choiceMessages, ...props.messages };
  const blocked = props.disabled || props.readOnly;
  const setInput = (next: string) => {
    if (
      pendingRestore.current?.from === inputValue &&
      pendingRestore.current.to === next
    )
      return;
    pendingRestore.current = null;
    if (props.inputValue === undefined) changeDraft(next);
    props.onInputValueChange?.(next);
  };
  const restoreInput = (next: string) => {
    if (next === inputValue) return;
    if (
      pendingRestore.current?.from === inputValue &&
      pendingRestore.current.to === next
    )
      return;
    pendingRestore.current = { from: inputValue, to: next };
    if (props.inputValue === undefined) changeDraft(next);
    else props.onInputValueChange?.(next);
  };
  const setValue = (next: string) => {
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };
  useEffect(() => {
    if (
      previousSelection.current.value !== value ||
      previousSelection.current.label !== label
    ) {
      previousSelection.current = { value, label };
      restoreInput(label);
    }
  }, [value, label]);
  useEffect(() => {
    if (choiceWarningsEnabled() && value && !selected)
      console.warn(
        `DDS choice: no label supplied for selected ID ${JSON.stringify(value)}; pass selectedOption when the selection is outside items.`,
      );
  }, [value, selected]);
  useEffect(() => {
    const form = validationRef.current?.form;
    if (!form) return;
    // A task, not a microtask: after a reset-button click, microtasks run
    // before the browser resets the controls and would be overwritten.
    const reset = (event: Event) =>
      setTimeout(() => {
        if (event.defaultPrevented) return;
        props.onFormReset?.();
        const resetValue = props.value ?? props.defaultValue ?? "";
        const resetLabel = resolveLabel(resetValue);
        previousSelection.current = { value: resetValue, label: resetLabel };
        if (props.value === undefined) setInternal(resetValue);
        const resetQuery = props.defaultInputValue ?? resetLabel;
        pendingRestore.current = null;
        if (props.inputValue === undefined) changeDraft(resetQuery);
        else restoreInput(resetQuery);
        setOpen(false);
        if (visibleRef.current instanceof HTMLInputElement)
          visibleRef.current.value = props.inputValue ?? resetQuery;
        if (validationRef.current) validationRef.current.value = resetValue;
      });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [
    props.defaultValue,
    props.defaultInputValue,
    props.value,
    props.inputValue,
    props.items,
    props.selectedOption,
    props.form,
  ]);
  // The rows shown when the field lost focus with the list open (see onBlur).
  const [held, setHeld] = useState<ChoiceOption[] | null>(null);
  if (held && !open) setHeld(null);
  const openRef = useRef(open);
  openRef.current = open;
  /** Closes the list after a press elsewhere has finished, unless focus came back to it. */
  const closeAfterLeaving = (field: Element | null) => {
    const settle = () =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const now = document.activeElement;
          if (!openRef.current || field?.contains(now) || now?.closest(".dds-choice-content"))
            return;
          setOpen(false);
          // Closing can hand focus back to the field or drop it on the page; it belongs to
          // the control that took it.
          const keep = () => {
            const lost = document.activeElement;
            if (now instanceof HTMLElement && (!lost || lost === document.body || field?.contains(lost)))
              now.focus({ preventScroll: true });
          };
          requestAnimationFrame(keep);
          setTimeout(keep, 100);
        }),
      );
    // A pointer press is still down when the field blurs: wait for its click to land.
    const release = () => {
      document.removeEventListener("pointerup", release, true);
      settle();
    };
    document.addEventListener("pointerup", release, true);
    // Keyboard moves have no pointerup; this also covers a pointerup that never comes.
    setTimeout(release, 400);
  };
  const filtered = useMemo(
    () =>
      props.searchable &&
      props.filterMode !== "external" &&
      inputValue !== label
        ? props.items.filter((item) =>
            props.matchItem
              ? props.matchItem(item, inputValue)
              : item.label
                  .toLocaleLowerCase()
                  .includes(inputValue.toLocaleLowerCase()),
          )
        : props.items,
    [props.items, props.searchable, props.filterMode, inputValue, label, props.matchItem],
  );
  const items = (open && held) || filtered;
  const collection = useMemo(
    () =>
      createListCollection({
        items,
        itemToString: (item) => item.label,
        itemToValue: (item) => item.value,
        isItemDisabled: (item) => !!item.disabled,
      }),
    [items],
  );
  const virtual = !!props.virtualization;
  const configuredHeight = props.virtualization
    ? props.virtualization.itemHeight
    : undefined;
  const height = Number.isFinite(configuredHeight)
    ? Math.max(40, configuredHeight!)
    : 40;
  const activeIndex = items.findIndex((item) => item.value === highlight);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => height,
    overscan: props.virtualization ? (props.virtualization.overscan ?? 5) : 5,
    enabled: virtual && open,
    initialRect: { width: 0, height: 320 },
    rangeExtractor: (range) => {
      const indexes = defaultRangeExtractor(range);
      if (activeIndex >= 0 && !indexes.includes(activeIndex))
        indexes.push(activeIndex);
      return indexes.sort((a, b) => a - b);
    },
  });
  useEffect(() => {
    setHighlight(null);
    if (virtual && open)
      virtualizer.scrollToIndex(
        Math.max(
          0,
          items.findIndex((item) => item.value === value),
        ),
        { align: props.centerSelected ? "center" : "auto" },
      );
  }, [items, open]);
  // Ark resets the list before highlighting an option. Use its first scroll
  // request to center the selection, then just keep keyboard moves in view.
  const centerOnOpen = useRef(false);
  function scrollToOption({ index, getElement }: {
    index: number;
    getElement: () => HTMLElement | null;
  }) {
    const selected = centerOnOpen.current
      ? items.findIndex((item) => item.value === value)
      : -1;
    centerOnOpen.current = false;
    if (virtual) {
      if (selected >= 0) virtualizer.scrollToIndex(selected, { align: "center" });
      else virtualizer.scrollToIndex(index, { align: "auto" });
      return;
    }
    const content = scrollRef.current;
    const option = selected >= 0
      ? content?.querySelector<HTMLElement>('[data-part="item"][data-state="checked"]')
      : getElement();
    if (!content || !option) return;
    const row = option.getBoundingClientRect();
    const top = row.top - content.getBoundingClientRect().top - content.clientTop;
    const bottom = top + row.height - content.clientHeight;
    if (selected >= 0) content.scrollTop += (top + bottom) / 2;
    else if (top < 0) content.scrollTop += top;
    else if (bottom > 0) content.scrollTop += bottom;
  }
  const Parts = props.searchable ? C : S;
  const rows = virtual
    ? virtualizer
        .getVirtualItems()
        .map((row) => ({ index: row.index, start: row.start }))
    : items.map((_, index) => ({ index, start: 0 }));
  // Keep the active row mounted even before the scroll element has a measured range.
  if (
    virtual &&
    activeIndex >= 0 &&
    !rows.some((row) => row.index === activeIndex)
  )
    rows.push({ index: activeIndex, start: activeIndex * height });
  const status = props.loading
    ? messages.loading
    : props.error
      ? typeof props.error === "string"
        ? props.error
        : messages.error
      : items.length === 0
        ? messages.empty
        : "";
  const rootProps = {
    collection,
    value: value ? [value] : [],
    open: open && !blocked,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    onOpenChange: (details: { open: boolean }) => {
      if (blocked) return;
      centerOnOpen.current = details.open && !!props.centerSelected;
      setOpen(details.open);
    },
    onValueChange: (details: { value: string[] }) => {
      if (blocked || composing.current) return;
      const next = details.value[0] ?? "";
      if (next !== value) setValue(next);
    },
    onHighlightChange: (details: { highlightedValue: string | null }) =>
      setHighlight(details.highlightedValue),
    scrollToIndexFn: virtual || props.centerSelected ? scrollToOption : undefined,
    positioning: {
      placement: "bottom-start" as const,
      sameWidth: true,
      gutter: 4,
      strategy: portalMount?.matches('[role="dialog"], [role="alertdialog"]')
        ? ("fixed" as const)
        : ("absolute" as const),
      hideWhenDetached: !!portalMount?.matches(
        '[role="dialog"], [role="alertdialog"]',
      ),
    },
  };
  const inputProps = props.searchable
    ? {
        inputValue,
        onInputValueChange: (details: {
          inputValue: string;
          reason?: string;
        }) => {
          const stale =
            consumedOnBlur.current === details.inputValue &&
            details.reason === "input-change" &&
            visibleRef.current?.ownerDocument.activeElement !== visibleRef.current;
          consumedOnBlur.current = null;
          if (stale) return;
          if (!blocked && details.inputValue !== inputValue)
            setInput(details.inputValue);
        },
        selectionBehavior: "preserve" as const,
        ...(props.autoHighlight
          ? { inputBehavior: "autohighlight" as const }
          : {}),
      }
    : {};
  return (
    <Parts.Root
      {...rootProps}
      {...inputProps}
      id={props.id}
      // A consumer id lands on the control a <label htmlFor> targets (text box,
      // or SelectPicker's button), not on Zag's prefixed part IDs.
      ids={
        props.id
          ? props.searchable
            ? { input: props.id }
            : { trigger: props.id }
          : undefined
      }
      className={props.rootClass ? `dds-choice ${props.rootClass}` : "dds-choice"}
      data-label-placement={props.labelPlacement ?? "outside"}
      data-has-value={value || inputValue ? "" : undefined}
    >
      {props.label && (
        <Parts.Label
          className="dds-choice-label"
          onClick={() => visibleRef.current?.focus()}
        >
          {props.label}
        </Parts.Label>
      )}
      <Parts.Control
        className="dds-choice-control"
        data-has-icon={selected?.icon ? "" : undefined}
      >
        {selected?.icon ? <ChoiceIcon icon={selected.icon} label={selected.label} /> : null}
        {props.searchable ? (
          <C.Input
            ref={(node) => {
              visibleRef.current = node;
            }}
            className="dds-choice-input"
            aria-label={props["aria-label"]}
            aria-labelledby={props["aria-labelledby"]}
            aria-describedby={props["aria-describedby"]}
            aria-required={props.required}
            placeholder={props.placeholder}
            inputMode={props.inputMode}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={() => {
              composing.current = false;
            }}
            onKeyDown={(event) => {
              if (composing.current && event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            onFocus={() => setHeld(null)}
            onBlur={(event) => {
              // Restoring the label below unfilters the list. While it is open, keep
              // the rows on screen: a list that grew under the pointer would take the
              // pointerup meant for the control pressed below, and Ark's outside-press
              // check would see the press inside the list and leave it open.
              if (open) setHeld(items);
              // Ark's outside-press check alone missed a press on another control on slower
              // machines, leaving the list open over it. Once that press is over, close the
              // list if focus is still outside the field and the list. Closing during the press
              // would pull focus back into the field and the control would lose its click.
              const field = event.currentTarget.closest('[data-scope="combobox"][data-part="root"]');
              if (open) closeAfterLeaving(field);
              if (props.commitDraft) {
                // The DOM holds the latest keystroke; Ark's input state may still be queued.
                consumedOnBlur.current = event.currentTarget.value;
                const next = blocked
                  ? null
                  : props.commitDraft(event.currentTarget.value);
                if (next !== null && next !== value) {
                  setValue(next);
                  restoreInput(resolveLabel(next));
                } else restoreInput(label);
                return;
              }
              if (value) restoreInput(label);
            }}
          />
        ) : null}
        <Parts.Trigger
          ref={(node) => {
            if (!props.searchable) visibleRef.current = node;
          }}
          className="dds-choice-trigger"
          aria-label={props.searchable ? messages.open : props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
          aria-required={props.required}
        >
          {props.searchable ? (
            (props.triggerContent ?? "⌄")
          ) : (
            <span className="dds-choice-value">
              {label || props.placeholder || messages.open}
            </span>
          )}
        </Parts.Trigger>
        {props.clearable && !blocked && (value || inputValue) ? (
          <button
            className="dds-choice-clear"
            type="button"
            aria-label={messages.clear}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              setValue("");
              setInput("");
              setOpen(false);
              visibleRef.current?.focus();
            }}
          >
            ×
          </button>
        ) : null}
      </Parts.Control>
      {/* The native validation input stores one ID, never a second option collection.
          Hidden by choice.css; no style attribute, which a style-src-attr CSP blocks. */}
      <input
        ref={validationRef}
        className="dds-choice-validation"
        tabIndex={-1}
        aria-hidden="true"
        name={props.name}
        form={props.form}
        value={value}
        required={props.required}
        disabled={props.disabled}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault();
          visibleRef.current?.focus();
        }}
      />
      <div className="dds-choice-status" role="status" aria-live="polite">
        {status}
        {props.error && props.onRetry ? (
          <button
            className="dds-choice-retry"
            type="button"
            onClick={props.onRetry}
          >
            {messages.retry}
          </button>
        ) : null}
      </div>
      {portalMount && (
        <Portal container={{ current: portalMount }}>
          <Parts.Positioner className="dds-choice-positioner">
            {/* choice.css gives the list its 320px cap and scrolling. */}
            <Parts.Content
              ref={scrollRef}
              className="dds-choice-content"
            >
              <div
                style={
                  virtual
                    ? {
                        height: virtualizer.getTotalSize(),
                        position: "relative",
                      }
                    : undefined
                }
              >
                {rows.map((row) => {
                  const item = items[row.index]!;
                  return (
                    <Parts.Item
                      key={item.value}
                      item={item}
                      className="dds-choice-item"
                      data-has-icon={item.icon ? "" : undefined}
                      aria-posinset={row.index + 1}
                      aria-setsize={items.length}
                      style={
                        virtual
                          ? {
                              position: "absolute",
                              top: 0,
                              left: 0,
                              width: "100%",
                              height,
                              transform: `translateY(${row.start}px)`,
                            }
                          : undefined
                      }
                    >
                      {item.icon ? <ChoiceIcon icon={item.icon} label={item.label} /> : null}
                      <Parts.ItemText>{item.label}</Parts.ItemText>
                      {item.description ? (
                        <span className="dds-choice-description">
                          {item.description}
                        </span>
                      ) : null}
                    </Parts.Item>
                  );
                })}
              </div>
            </Parts.Content>
          </Parts.Positioner>
        </Portal>
      )}
    </Parts.Root>
  );
}
