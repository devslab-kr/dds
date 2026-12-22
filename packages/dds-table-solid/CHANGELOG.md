# @devslab/dds-table

## 0.39.0

### Patch Changes

- Updated dependencies [012f94b]
  - @devslab/dds-css@0.39.0
  - @devslab/dds-tokens@0.39.0

## 0.38.3

### Patch Changes

- @devslab/dds-tokens@0.38.3
- @devslab/dds-css@0.38.3

## 0.38.2

### Patch Changes

- @devslab/dds-tokens@0.38.2
- @devslab/dds-css@0.38.2

## 0.38.1

### Patch Changes

- @devslab/dds-tokens@0.38.1
- @devslab/dds-css@0.38.1

## 0.38.0

### Patch Changes

- @devslab/dds-tokens@0.38.0
- @devslab/dds-css@0.38.0

## 0.37.2

### Patch Changes

- 403ef33: Accept any compatible `solid-js` 1.x release (`^1.9.19`) instead of exactly 1.9.19, and let site-kit's optional TanStack Solid router and start peers float within their major (`^1.170.30`, `^1.168.47`). Products can now take Solid and TanStack security patches without waiting for a DDS release. DDS still builds and tests against the floor versions.
  - @devslab/dds-tokens@0.37.2
  - @devslab/dds-css@0.37.2

## 0.37.1

### Patch Changes

- @devslab/dds-tokens@0.37.1
- @devslab/dds-css@0.37.1

## 0.37.0

### Patch Changes

- Updated dependencies [7db979d]
  - @devslab/dds-css@0.37.0
  - @devslab/dds-tokens@0.37.0

## 0.36.0

### Patch Changes

- Updated dependencies [ab136bf]
  - @devslab/dds-css@0.36.0
  - @devslab/dds-tokens@0.36.0

## 0.35.1

### Patch Changes

- 41da5e0: Raise the `solid-js` pin (dependency and peer) from 1.9.15 to 1.9.19. Solid 1.9.19 depends on `seroval ~1.6.11` / `seroval-plugins ~1.6.8`, so consumers no longer need a pnpm override to escape the vulnerable seroval 1.6.4 that 1.9.15 pulled in.
  - @devslab/dds-tokens@0.35.1
  - @devslab/dds-css@0.35.1

## 0.35.0

### Patch Changes

- Updated dependencies [b77822f]
  - @devslab/dds-css@0.35.0
  - @devslab/dds-tokens@0.35.0

## 0.34.0

### Patch Changes

- Updated dependencies [9ecb4a7]
  - @devslab/dds-tokens@0.34.0
  - @devslab/dds-css@0.34.0

## 0.33.0

### Patch Changes

- Updated dependencies [79314c2]
  - @devslab/dds-tokens@0.33.0
  - @devslab/dds-css@0.33.0

## 0.32.2

### Patch Changes

- Updated dependencies [f5c4c49]
  - @devslab/dds-tokens@0.32.2
  - @devslab/dds-css@0.32.2

## 0.32.1

### Patch Changes

- Updated dependencies [ca0cd38]
  - @devslab/dds-tokens@0.32.1
  - @devslab/dds-css@0.32.1

## 0.32.0

### Patch Changes

- @devslab/dds-tokens@0.32.0
- @devslab/dds-css@0.32.0

## 0.31.0

### Patch Changes

- @devslab/dds-tokens@0.31.0
- @devslab/dds-css@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [96c2465]
  - @devslab/dds-css@0.30.0
  - @devslab/dds-tokens@0.30.0

## 0.29.2

### Patch Changes

- Updated dependencies [6ab7a49]
  - @devslab/dds-tokens@0.29.2
  - @devslab/dds-css@0.29.2

## 0.29.1

### Patch Changes

- Updated dependencies
  - @devslab/dds-css@0.29.1
  - @devslab/dds-tokens@0.29.1

## 0.29.0

### Patch Changes

- Updated dependencies [c645ff6]
  - @devslab/dds-css@0.29.0
  - @devslab/dds-tokens@0.29.0

## 0.28.0

### Patch Changes

- @devslab/dds-tokens@0.28.0
- @devslab/dds-css@0.28.0

## 0.27.0

### Patch Changes

- Updated dependencies [867b98b]
  - @devslab/dds-css@0.27.0
  - @devslab/dds-tokens@0.27.0

## 0.26.0

### Patch Changes

- Updated dependencies [cf70f0f]
  - @devslab/dds-css@0.26.0
  - @devslab/dds-tokens@0.26.0

## 0.25.1

### Patch Changes

- @devslab/dds-tokens@0.25.1
- @devslab/dds-css@0.25.1

## 0.25.0

### Patch Changes

- @devslab/dds-tokens@0.25.0
- @devslab/dds-css@0.25.0

## 0.24.0

### Patch Changes

- Updated dependencies [a9630e0]
  - @devslab/dds-css@0.24.0
  - @devslab/dds-tokens@0.24.0

## 0.23.0

### Patch Changes

- @devslab/dds-tokens@0.23.0
- @devslab/dds-css@0.23.0

## 0.22.1

### Patch Changes

- Updated dependencies [4532626]
  - @devslab/dds-css@0.22.1
  - @devslab/dds-tokens@0.22.1

## 0.22.0

### Minor Changes

- 52d463b: Add matching general-purpose Input/InputGroup, virtualized Combobox and SelectPicker, DropdownMenu, Popover, and standalone Calendar to Solid and React. Share calendar views with DatePicker while preserving draft validation and ISO storage. Publish explicit component subpaths without adding table engines to UI imports.

  Rename the Solid table implementation to @devslab/dds-table-solid. Keep @devslab/dds-table as a compatible same-version re-export, preserving existing consumers. No external consumer migration is required by this release.

### Patch Changes

- Updated dependencies [52d463b]
  - @devslab/dds-css@0.22.0
  - @devslab/dds-tokens@0.22.0

## 0.21.2

### Patch Changes

- @devslab/dds-tokens@0.21.2
- @devslab/dds-css@0.21.2

## 0.21.1

### Patch Changes

- Updated dependencies [73ae274]
  - @devslab/dds-css@0.21.1
  - @devslab/dds-tokens@0.21.1

## 0.21.0

### Patch Changes

- @devslab/dds-tokens@0.21.0
- @devslab/dds-css@0.21.0

## 0.20.0

### Patch Changes

- @devslab/dds-tokens@0.20.0
- @devslab/dds-css@0.20.0

## 0.19.0

### Minor Changes

- 22d2cea: Add opt-in column resizing with keyboard controls and full width reset, controlled server sorting, and row selection. Preserve existing client sorting, server-order descriptions, and pagination links. Supply application-owned resize labels and callbacks without coupling the table to application analytics or business data.

### Patch Changes

- Updated dependencies [22d2cea]
  - @devslab/dds-css@0.19.0
  - @devslab/dds-tokens@0.19.0

## 0.18.0

### Patch Changes

- @devslab/dds-tokens@0.18.0
- @devslab/dds-css@0.18.0

## 0.17.1

### Patch Changes

- @devslab/dds-tokens@0.17.1
- @devslab/dds-css@0.17.1

## 0.17.0

### Patch Changes

- @devslab/dds-tokens@0.17.0
- @devslab/dds-css@0.17.0

## 0.16.0

### Patch Changes

- @devslab/dds-tokens@0.16.0
- @devslab/dds-css@0.16.0

## 0.15.0

### Patch Changes

- @devslab/dds-tokens@0.15.0
- @devslab/dds-css@0.15.0

## 0.14.1

### Patch Changes

- @devslab/dds-tokens@0.14.1
- @devslab/dds-css@0.14.1

## 0.14.0

### Patch Changes

- @devslab/dds-tokens@0.14.0
- @devslab/dds-css@0.14.0

## 0.13.0

### Patch Changes

- @devslab/dds-tokens@0.13.0
- @devslab/dds-css@0.13.0

## 0.12.2

### Patch Changes

- @devslab/dds-tokens@0.12.2
- @devslab/dds-css@0.12.2

## 0.12.1

### Patch Changes

- @devslab/dds-tokens@0.12.1
- @devslab/dds-css@0.12.1

## 0.12.0

### Patch Changes

- @devslab/dds-tokens@0.12.0
- @devslab/dds-css@0.12.0

## 0.11.1

### Patch Changes

- Updated dependencies [c99f56e]
  - @devslab/dds-css@0.11.1
  - @devslab/dds-tokens@0.11.1

## 0.11.0

### Minor Changes

- 6f4a2bc: A DataTable package, a status-pill factory and a console shell.

  `@devslab/dds-table` ships a `DataTable` component built on TanStack Table (pinned to the exact version `9.2.4`). Sorting is decided by the data shape, not a flag: `sort="client"` for a table holding its whole list, `sort={{ statedOrder }}` for a server-ordered, cursor-paged one — sorting a single page of the latter would misreport the whole. Paging is a plain link (`page.nextHref`), never a button, so cursor pagination works without JavaScript. Folding narrow columns is a CSS media query, not client-side column-visibility state. Every label the component renders is a required prop; none are baked in. `@devslab/dds-solid` adds `createStatusPill` — a factory whose rule is fixed (an unknown value in a closed domain throws, in an open domain it renders as raw text) while the domains, tones and labels are entirely the consumer's — and `ConsoleShell`, a rail-and-main layout with a skip link, a responsive nav drawer, and a page header; navigation items, copy, and routing are the product's. `@devslab/dds-css` gains the `.dds-table*` and `.dds-console-shell*` styles those two consume, plus a `.dds-visually-hidden` utility.

  DataTable 패키지, status-pill 팩토리, 콘솔 셸.

  `@devslab/dds-table`은 TanStack Table(`9.2.4` 정확히 고정) 위에 지은 `DataTable` 컴포넌트를 낸다. 정렬은 플래그가 아니라 데이터 모양이 정한다 — 테이블이 전체 목록을 들고 있으면 `sort="client"`, 서버가 정렬해 커서로 페이징한 것이면 `sort={{ statedOrder }}`(후자의 한 페이지만 정렬하면 전체를 잘못 보고하게 된다). 페이징은 버튼이 아니라 평범한 링크(`page.nextHref`)라 JavaScript 없이도 커서 페이징이 동작한다. 좁은 컬럼 접기는 클라이언트 쪽 컬럼 표시 상태가 아니라 CSS 미디어 쿼리다. 컴포넌트가 렌더링하는 모든 라벨은 필수 prop이고, 내장된 것은 하나도 없다. `@devslab/dds-solid`는 `createStatusPill`을 추가한다 — 규칙은 고정(닫힌 도메인의 미지 값은 throw, 열린 도메인은 원문 텍스트로 렌더링)이고 도메인·톤·라벨은 전적으로 소비자 몫이다 — 그리고 `ConsoleShell`(skip 링크·반응형 내비 드로어·페이지 헤더를 가진 레일+본문 레이아웃이며, 내비 항목·문구·라우팅은 제품이 정한다). `@devslab/dds-css`는 이 둘이 쓰는 `.dds-table*`·`.dds-console-shell*` 스타일과 `.dds-visually-hidden` 유틸리티를 얻는다.

### Patch Changes

- Updated dependencies [6f4a2bc]
  - @devslab/dds-css@0.11.0
  - @devslab/dds-tokens@0.11.0
