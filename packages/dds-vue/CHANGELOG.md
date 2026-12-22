# @devslab/dds-vue

## 0.39.0

### Minor Changes

- 012f94b: Add optional `ChoiceOption.icon` to `Combobox` and `SelectPicker` in React, Solid and Vue. The list and selected control show a decorative image or, when the image is missing or fails to load, the first character of `fallback` or `label`. Options without icons keep their existing appearance. Labels, search and submitted values stay the same.

### Patch Changes

- Updated dependencies [012f94b]
  - @devslab/dds-css@0.39.0
  - @devslab/dds-tokens@0.39.0
  - @devslab/dds-icons@0.39.0

## 0.38.3

### Patch Changes

- @devslab/dds-tokens@0.38.3
- @devslab/dds-css@0.38.3
- @devslab/dds-icons@0.38.3

## 0.38.2

### Patch Changes

- @devslab/dds-tokens@0.38.2
- @devslab/dds-css@0.38.2
- @devslab/dds-icons@0.38.2

## 0.38.1

### Patch Changes

- fa19bdc: Update Ark UI to 5.40.3 for Solid, React and Vue. Align the Solid dialog's focus trap and background isolation helpers with Ark UI's Zag 1.49.2 dependencies. Keep the selected time centered when opening a React or Solid TimePicker.
  - @devslab/dds-tokens@0.38.1
  - @devslab/dds-css@0.38.1
  - @devslab/dds-icons@0.38.1

## 0.38.0

### Patch Changes

- @devslab/dds-tokens@0.38.0
- @devslab/dds-css@0.38.0
- @devslab/dds-icons@0.38.0

## 0.37.2

### Patch Changes

- @devslab/dds-tokens@0.37.2
- @devslab/dds-css@0.37.2
- @devslab/dds-icons@0.37.2

## 0.37.1

### Patch Changes

- @devslab/dds-tokens@0.37.1
- @devslab/dds-css@0.37.1
- @devslab/dds-icons@0.37.1

## 0.37.0

### Patch Changes

- Updated dependencies [7db979d]
  - @devslab/dds-css@0.37.0
  - @devslab/dds-tokens@0.37.0
  - @devslab/dds-icons@0.37.0

## 0.36.0

### Minor Changes

- ab136bf: Dialog takes an optional `closeLabel`: a close (X) icon button in the top inline-end corner, named by that label (React and Solid also pass it to `frame` as `parts.close`). Dialog actions now keep one step of space from free content above them; after a description the gap is unchanged. Data grids (React, Vue) center every cell on the row's middle line, including cells that render badges or buttons, and export `actionColumn(label, column?)` for a trailing row-actions column pinned to the end edge.

### Patch Changes

- Updated dependencies [ab136bf]
  - @devslab/dds-css@0.36.0
  - @devslab/dds-tokens@0.36.0
  - @devslab/dds-icons@0.36.0

## 0.35.1

### Patch Changes

- @devslab/dds-tokens@0.35.1
- @devslab/dds-css@0.35.1
- @devslab/dds-icons@0.35.1

## 0.35.0

### Minor Changes

- b77822f: SegmentedControl's chosen face slides to the new choice (D-055): one `.dds-segmented__indicator` in the track, placed on the chosen item and moved over `motion.duration.base` with the standard easing when the choice changes (not on a first placement or a resize; 0ms under `prefers-reduced-motion`). React, Solid and Vue measure it with the same small function. Where there is no `ResizeObserver` — a server render, a jsdom test, an old browser — it does nothing: the indicator stays hidden and the chosen item paints its own face, as before, so consumers' tests need no polyfill.

### Patch Changes

- Updated dependencies [b77822f]
  - @devslab/dds-css@0.35.0
  - @devslab/dds-tokens@0.35.0
  - @devslab/dds-icons@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [9ecb4a7]
  - @devslab/dds-tokens@0.34.0
  - @devslab/dds-css@0.34.0
  - @devslab/dds-icons@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [79314c2]
  - @devslab/dds-tokens@0.33.0
  - @devslab/dds-css@0.33.0
  - @devslab/dds-icons@0.33.0

## 0.32.2

### Patch Changes

- Updated dependencies [f5c4c49]
  - @devslab/dds-tokens@0.32.2
  - @devslab/dds-css@0.32.2
  - @devslab/dds-icons@0.32.2

## 0.32.1

### Patch Changes

- Updated dependencies [ca0cd38]
  - @devslab/dds-tokens@0.32.1
  - @devslab/dds-css@0.32.1
  - @devslab/dds-icons@0.32.1

## 0.32.0

### Patch Changes

- @devslab/dds-tokens@0.32.0
- @devslab/dds-css@0.32.0
- @devslab/dds-icons@0.32.0

## 0.31.0

### Patch Changes

- @devslab/dds-tokens@0.31.0
- @devslab/dds-css@0.31.0
- @devslab/dds-icons@0.31.0

## 0.30.0

### Minor Changes

- 96c2465: Add matching loading, update, promise and action Toast support to React, Solid
  and Vue while retaining Ark UI, DDS styling and the existing show/dismiss/clear
  API. Promise notifications preserve the operation's result/error and cannot
  overwrite a manual update or reappear after dismissal, clearing or disposal.
  Add shared loading/action presentation and bilingual usage documentation.

### Patch Changes

- Updated dependencies [96c2465]
  - @devslab/dds-css@0.30.0
  - @devslab/dds-tokens@0.30.0
  - @devslab/dds-icons@0.30.0

## 0.29.2

### Patch Changes

- Updated dependencies [6ab7a49]
  - @devslab/dds-tokens@0.29.2
  - @devslab/dds-css@0.29.2
  - @devslab/dds-icons@0.29.2

## 0.29.1

### Patch Changes

- Show DDS chevrons in Vue SelectPicker, keep selected labels on one line with their full text available on hover, and wrap full option labels in its popup. Add the default DDS search icon to Vue search inputs without changing input, IME or clear events. Add canonical settings and log-out icons for product controls.
- Updated dependencies
  - @devslab/dds-css@0.29.1
  - @devslab/dds-icons@0.29.1
  - @devslab/dds-tokens@0.29.1

## 0.29.0

### Minor Changes

- c645ff6: Add composable Layout, LeftNav and TopNav with shared geometry and typography across React, Solid, Vue and Svelte. Preserve ConsoleShell compatibility, add optional group disclosure and decorative icons, and unify mobile focus and keyboard navigation. Includes the new minimal Svelte application-shell package.

### Patch Changes

- Updated dependencies [c645ff6]
  - @devslab/dds-css@0.29.0
  - @devslab/dds-tokens@0.29.0
  - @devslab/dds-icons@0.29.0

## 0.28.0

### Minor Changes

- 833f1c4: Extend native Vue controls, choices, calendars, overlays, toast, console shell and async/status helpers with isolated component entries. Add a separate AG Grid Community based Vue table adapter with semantic DDS theming, native Vue grid options and SSR placeholders.

### Patch Changes

- @devslab/dds-tokens@0.28.0
- @devslab/dds-css@0.28.0
- @devslab/dds-icons@0.28.0

## 0.27.0

### Minor Changes

- 867b98b: Add the first native Vue 3 DDS package: Button, Icon, Input and Ark UI DatePicker, with canonical date validation, accessible labels, focus/keyboard support and shared CSS. Migrate EDS Desktop consumers first; expand the inventory only when needed.

### Patch Changes

- Updated dependencies [867b98b]
- Updated dependencies [867b98b]
  - @devslab/dds-css@0.27.0
  - @devslab/dds-icons@0.27.0
  - @devslab/dds-tokens@0.27.0
