# @devslab/dds-table

## 0.39.0

### Patch Changes

- @devslab/dds-table-solid@0.39.0

## 0.38.3

### Patch Changes

- @devslab/dds-table-solid@0.38.3

## 0.38.2

### Patch Changes

- @devslab/dds-table-solid@0.38.2

## 0.38.1

### Patch Changes

- @devslab/dds-table-solid@0.38.1

## 0.38.0

### Patch Changes

- @devslab/dds-table-solid@0.38.0

## 0.37.2

### Patch Changes

- 403ef33: Accept any compatible `solid-js` 1.x release (`^1.9.19`) instead of exactly 1.9.19, and let site-kit's optional TanStack Solid router and start peers float within their major (`^1.170.30`, `^1.168.47`). Products can now take Solid and TanStack security patches without waiting for a DDS release. DDS still builds and tests against the floor versions.
- Updated dependencies [403ef33]
  - @devslab/dds-table-solid@0.37.2

## 0.37.1

### Patch Changes

- @devslab/dds-table-solid@0.37.1

## 0.37.0

### Patch Changes

- @devslab/dds-table-solid@0.37.0

## 0.36.0

### Patch Changes

- @devslab/dds-table-solid@0.36.0

## 0.35.1

### Patch Changes

- 41da5e0: Raise the `solid-js` pin (dependency and peer) from 1.9.15 to 1.9.19. Solid 1.9.19 depends on `seroval ~1.6.11` / `seroval-plugins ~1.6.8`, so consumers no longer need a pnpm override to escape the vulnerable seroval 1.6.4 that 1.9.15 pulled in.
- Updated dependencies [41da5e0]
  - @devslab/dds-table-solid@0.35.1

## 0.35.0

### Patch Changes

- @devslab/dds-table-solid@0.35.0

## 0.34.0

### Patch Changes

- @devslab/dds-table-solid@0.34.0

## 0.33.0

### Patch Changes

- @devslab/dds-table-solid@0.33.0

## 0.32.2

### Patch Changes

- @devslab/dds-table-solid@0.32.2

## 0.32.1

### Patch Changes

- @devslab/dds-table-solid@0.32.1

## 0.32.0

### Patch Changes

- @devslab/dds-table-solid@0.32.0

## 0.31.0

### Patch Changes

- @devslab/dds-table-solid@0.31.0

## 0.30.0

### Patch Changes

- @devslab/dds-table-solid@0.30.0

## 0.29.2

### Patch Changes

- @devslab/dds-table-solid@0.29.2

## 0.29.1

### Patch Changes

- @devslab/dds-table-solid@0.29.1

## 0.29.0

### Patch Changes

- @devslab/dds-table-solid@0.29.0

## 0.28.0

### Patch Changes

- @devslab/dds-table-solid@0.28.0

## 0.27.0

### Patch Changes

- @devslab/dds-table-solid@0.27.0

## 0.26.0

### Patch Changes

- @devslab/dds-table-solid@0.26.0

## 0.25.1

### Patch Changes

- @devslab/dds-table-solid@0.25.1

## 0.25.0

### Patch Changes

- @devslab/dds-table-solid@0.25.0

## 0.24.0

### Patch Changes

- @devslab/dds-table-solid@0.24.0

## 0.23.0

### Patch Changes

- @devslab/dds-table-solid@0.23.0

## 0.22.1

### Patch Changes

- @devslab/dds-table-solid@0.22.1

## 0.22.0

### Minor Changes

- 52d463b: Add matching general-purpose Input/InputGroup, virtualized Combobox and SelectPicker, DropdownMenu, Popover, and standalone Calendar to Solid and React. Share calendar views with DatePicker while preserving draft validation and ISO storage. Publish explicit component subpaths without adding table engines to UI imports.

  Rename the Solid table implementation to @devslab/dds-table-solid. Keep @devslab/dds-table as a compatible same-version re-export, preserving existing consumers. No external consumer migration is required by this release.

### Patch Changes

- Updated dependencies [52d463b]
  - @devslab/dds-table-solid@0.22.0
