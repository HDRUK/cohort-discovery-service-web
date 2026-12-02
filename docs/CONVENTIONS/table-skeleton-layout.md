# Table loading skeletons

Tables built with `useTable` (and so `usePaginatedTable`) show MRT skeleton rows while their data loads. These rules keep the skeleton rows lined up with the loaded rows, so nothing jumps when the data arrives.

## Placeholder bar widths (handled by `useTable`)

By default MRT gives each skeleton bar a new random width whenever the bar is created. Bars are created again while a table loads and each time it reloads (a search, a page change), so the widths keep changing.

`useTable` sets a default `muiSkeletonProps` that picks each bar's width from a short list of percentages, using the cell's row and column position. The bars still look like varied text, but they are the same on every render. Percentages also mean a bar fills its column instead of changing the column's width. Don't use `Math.random()` here.

The checkbox column `useTable` adds for row selection gets a fixed 18×18 rounded square instead of a text bar. It sits in the same 42px box as `SquareCheckbox` (`m: 1.5` around it), at the same spot as the real checkbox square, so rows with a checkbox are the same height while loading. It has `flexShrink: 0` because in `layoutMode: "grid"` tables (e.g. `CollectionsTable`) each cell is a flex container, and the narrow checkbox column would otherwise squash the square.

A table can still pass its own `muiSkeletonProps` to replace the default entirely (including the checkbox placeholder).

## Columns with taller content

A text bar's box is 20px tall. When a column's cells hold something taller (an icon button, a chip), loaded rows end up taller than skeleton rows. Give that column's placeholder matching vertical margin through the column's own `muiTableBodyCellProps` (MRT merges it with the table's cell props):

```ts
{
  id: "concept_id",
  header: "OMOP Concept ID",
  Cell: ..., // the ID plus a small copy IconButton (30px tall)
  muiTableBodyCellProps: {
    sx: { "& .MuiSkeleton-root": { my: 0.625 } }, // 20px bar + 5px above and below = 30px
  },
}
```

The selector only matches while the table is loading, so loaded cells are unaffected.

## Column widths

The browser sizes table columns partly from their content. Give every column an explicit `size` (MRT passes it to each cell as a width) so skeleton and loaded rows get the same widths. A cell's width acts as a minimum, so content wider than `size` still pushes the column wider when the data loads: pick a `size` wide enough for the column's usual content. Without one, every column defaults to 180. TanStack clamps `size` to `[minSize, maxSize]`, so a `maxSize` below `size` silently shrinks the column. Keep `maxSize >= size`.

`layoutMode: "grid"` isn't needed for this. It makes each column's `size` a minimum width, so in a narrow pane the table scrolls sideways instead of squeezing the columns.

## Where it applies

- Every table built with `useTable` gets the stable bar widths and, with row selection, the checkbox placeholder.
- `QueriesTable` (Query History) relies on column sizes for its widths.
- `TermDirectory` gives the OMOP Concept ID column's placeholder extra margin for the copy button's height.

Tests: `src/hooks/__tests__/useTable.test.tsx`. Column widths and the Term Directory row height have no unit tests, because jsdom has no layout engine and doesn't apply the cell's placeholder margin the way a browser does.
