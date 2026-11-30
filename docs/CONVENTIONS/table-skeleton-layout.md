# Table loading skeletons and column widths

## The problem

material-react-table's default `layoutMode` is `"semantic"`: a plain `<table>` with `table-layout: auto`. The browser sizes each column from its cell content.

When a table renders without data (`data` undefined, so `isLoading` is true), MRT fills every cell with a skeleton bar of roughly the same width. When the real rows arrive, the browser re-divides the width based on the text, so the columns jump sideways. No skeleton shape can avoid this, because the final widths depend on the data.

## The convention

A table that shows MRT skeleton rows before its data (for example a `<Suspense>` fallback that renders the same table component with no data) should use:

```ts
usePaginatedTable<T>({
  layoutMode: "grid",
  columns, // give each column a `size`
  ...
});
```

In grid mode each cell is a flex item whose width comes from the column's `size`, so skeleton rows and loaded rows get identical widths.

Give every column an explicit `size`. Otherwise every column defaults to 180 and they come out equal width. TanStack clamps `size` to `[minSize, maxSize]`, so a `maxSize` below `size` silently shrinks the column. Keep `maxSize >= size`.

## Placeholder bar widths

By default MRT renders each skeleton bar at 100px, then picks a random width in a `useEffect`. That effect never runs on the server, so a server-rendered fallback and the browser can show different widths, and every visit looks different.

`QueriesTable` passes `muiSkeletonProps` as a function that picks a width from a short list using the cell's row and column position. The bars still look like varied text, but the server and browser always agree. Don't use `Math.random()` here for the same reason.

The checkbox column (`custom-row-select`, added by `useTable`) gets a fixed 18×18 rounded square instead of a text bar. It sits in the same 42px box as `SquareCheckbox` (`m: 1.5` around it, `flexShrink: 0` so the narrow grid cell can't squash it). That box is the tallest thing in a loaded row, so this also gives skeleton rows the same height as loaded rows (75px).

## Where it applies

- `src/modules/QueriesTable/QueriesTable.tsx` (Query History): the page's Suspense fallback renders `<QueriesTable />` with no data, then the loaded table replaces it.
- `CollectionsTable`, `CollectionHealth`, `CollectionTasksPanel`, `TermDirectory` and `FeatureFlagManager` already use `layoutMode: "grid"`.

The regression test is in `src/modules/QueriesTable/QueriesTable.test.tsx` ("column widths").
