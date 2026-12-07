# Search examples overlay

The NLP search bar (`CohortQueryInput`) shows a dropdown (`SearchOverlay`) with query examples and past queries while the input is focused and holds fewer than 3 characters.

## When it is hidden on focus

On the dashboard the search bar has `autoFocus`. When the page first loads, the bar is focused but the examples stay hidden until the user types, clicks out and back in, or interacts with the bar. This is the `suppressInitialExamples` state in `CohortQueryInput`.

## Remounts after the collections filter

`CohortBuilderClient` does not render the search bar while the collections filter ("X Selected") is open. Closing the filter mounts a new search bar, which autofocuses again. Without anything else, the new bar would treat this as a first page load and hide the examples.

To avoid that, `CohortBuilderClient` remembers whether the filter has been opened and passes `isInitialLoad={false}` once it has. With `isInitialLoad` set to `false`, an autofocused bar shows the examples straight away.

The overlay is a MUI `Popper`, which works out its position once when it opens and only recalculates on scroll or window resize. The filter closes with a 300ms `Collapse` animation, and the search bar mounts straight away, below the still-collapsing panel. If the overlay opened then, it would stay at that lower position while the bar slid up. So `CohortBuilderClient` passes `isLayoutSettled={false}` until the `Collapse` has finished (`SelectDatasets`' `onExited`), and the overlay only opens after that. The rest of the page still renders straight away, so nothing disappears during the animation.

## Props

| Component | Prop | Default | Meaning |
| --- | --- | --- | --- |
| `CohortQueryInput` | `isInitialLoad` | `true` | `false` on a remount, so an autofocused bar shows the examples. |
| `CohortQueryInput` | `isLayoutSettled` | `true` | `false` while the layout above the bar is still moving. The overlay only shows when it is `true`. |
| `SelectDatasets` | `onExited` | none | Called once the panel's closing animation has finished. |

Both `CohortQueryInput` defaults keep the old behaviour, so other uses of the component are not affected.

## State in `CohortBuilderClient`

- `hasOpenedCollectionsFilter` becomes `true` the first time the filter opens and stays `true`. It is passed as `isInitialLoad={!hasOpenedCollectionsFilter}`.
- `isCollectionsFilterClosed` becomes `false` when the filter opens and `true` again in `onExited`. It is passed as `isLayoutSettled`. It starts as `!open`, because the store keeps the filter's open state across page changes, so the dashboard can load with the filter already open.

Both are set during render (`if (open && ...) setState(...)`), React's pattern for updating state when a value changes, rather than in a `useEffect`.

Both live in `CohortBuilderClient` state, not the query builder store. The store is a single module-level instance that lasts for the whole browser tab, so a flag there would survive navigating away and back, and the first-load hiding would stop working for the rest of the session.

## Testing

`cypress/e2e/dashboard/search-overlay.cy.ts` opens and cancels the collections filter, then checks that the overlay is visible and that its top edge is at most 16px below the search bar. The `Popper` is offset 4px below the bar, and the rest allows for the field's outline. When the overlay is mispositioned, it is off by much more than that (over 100px).

The spec selects the search bar with `input[type="search"]:visible`, because the collections panel has its own search box that stays mounted, but hidden, when the panel is closed.

There are no unit tests for the positioning, because jsdom has no layout engine.
