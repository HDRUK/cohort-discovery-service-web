# Table loading skeletons and column widths

## The problem

material-react-table's default `layoutMode` is `"semantic"`: a plain `<table>` with `table-layout: auto`, where the browser sizes columns partly from their content.

When a table renders without data (`data` undefined, so `isLoading` is true), MRT fills every cell with a skeleton bar. By default each bar has a fixed pixel width, so the bars themselves help decide the column widths. When the real rows arrive, the browser re-divides the width based on the text, and the columns jump sideways.

## The convention

A table that shows MRT skeleton rows before its data (for example a `<Suspense>` fallback that renders the same table component with no data) should:

- **Give every column an explicit `size`.** MRT passes it to each cell as a width, and the browser keeps that width as long as the content fits. Without one, every column defaults to 180. TanStack clamps `size` to `[minSize, maxSize]`, so a `maxSize` below `size` silently shrinks the column. Keep `maxSize >= size`.
- **Give the placeholder bars percentage widths** (through `muiSkeletonProps`), so they fill whatever width the column has instead of changing it.

With both, skeleton rows and loaded rows get the same column widths. Measured on Query History, columns moved 0px when the data loaded, including with long query names that wrap.

`layoutMode: "grid"` also stops the jump, but it isn't needed. It makes each column's `size` a minimum width, so in a narrow pane the table scrolls sideways instead of squeezing the columns. The one case it handles that this approach doesn't is a single very long word with no spaces or hyphens, which the browser can't wrap and which can widen its column when it loads.

## Placeholder bar widths

By default MRT renders each skeleton bar at 100px, then picks a random width in a `useEffect`. That effect never runs on the server, so a server-rendered fallback and the browser can show different widths, and every visit looks different.

`QueriesTable` passes `muiSkeletonProps` as a function that picks a percentage width from a short list using the cell's row and column position. The bars still look like varied text, but the server and browser always agree. Don't use `Math.random()` here for the same reason.

The checkbox column (`custom-row-select`, added by `useTable`) gets a fixed 18×18 rounded square instead of a text bar. It sits in the same 42px box as `SquareCheckbox` (`m: 1.5` around it), at the same spot as the real checkbox square. That box is the tallest thing in a loaded row, so this also gives skeleton rows the same height as loaded rows (75px).

## Where it applies

- `src/modules/QueriesTable/QueriesTable.tsx` (Query History): the page's Suspense fallback renders `<QueriesTable />` with no data, then the loaded table replaces it.

The regression tests are in `src/modules/QueriesTable/QueriesTable.test.tsx` ("column widths" and "skeleton placeholders").
