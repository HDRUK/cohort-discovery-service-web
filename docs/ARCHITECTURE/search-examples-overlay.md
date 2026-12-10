# Search examples overlay

The NLP search bar (`CohortQueryInput`) shows a dropdown (`SearchOverlay`) with query examples and past queries while the input is focused and holds fewer than 3 characters.

## First page load

On the dashboard the search bar has `autoFocus`. When the page first loads, the bar is focused but the examples stay hidden until the user types, clicks out and back in, or interacts with the bar. This is the `suppressInitialExamples` state in `CohortQueryInput`.

## After the collections filter

`CohortBuilderClient` does not render the search bar while the collections filter ("X Selected") is open, so closing the filter mounts a new search bar.

The agreed design is that, after the filter closes, the search bar goes back to its default unfocused state and the examples stay closed:

- `CohortBuilderClient` keeps `hasOpenedCollectionsFilter` in local state. It becomes `true` the first time the filter opens and stays `true`, and the search bar gets `autoFocus={!hasOpenedCollectionsFilter}`. So only the first page load autofocuses the bar.
- `FilterDatasets` moves focus back to the "X Selected" chip when the panel closes (with Cancel, Save and Close or the chip itself), so keyboard and screen reader users keep their place instead of being sent back to the top of the page.

`hasOpenedCollectionsFilter` is set during render (`if (open && ...) setState(...)`), React's pattern for updating state when a value changes, rather than in a `useEffect`. It lives in component state, not the query builder store: the store lasts for the whole browser tab, so a flag there would survive navigating away and back, and the bar would stop autofocusing on later visits.

## Testing

`cypress/e2e/dashboard/search-overlay.cy.ts` opens and cancels the collections filter, then checks that the chip has focus, the search bar does not, and the overlay is not rendered.

The spec selects the search bar with `input[type="search"]:visible`, because the collections panel has its own search box that stays mounted, but hidden, when the panel is closed.
