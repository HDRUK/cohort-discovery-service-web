# Query builder state

The query builder keeps client state in two places. They are not duplicates: one holds the query, the other holds what the user is doing with the board at that moment.

|  | `useQueryBuilder` | `useCohortBuilderContext` |
| --- | --- | --- |
| Kind | Zustand store | React context |
| File | `src/store/queryBuilderStore.ts` | `src/providers/CohortBuilderProvider.tsx` |
| Holds | The rule tree, query name, selection, datasets, errors, and display state such as open guidance and shown descendants | The node being dragged on the board, the highlighted node, the DOM elements of sortable nodes, the pending scroll target and the "Insert" actions |
| Available | Anywhere in the app | Only inside `QueryBuilder`; the hook throws elsewhere |
| Lifetime | Until the page is reloaded. `selectedDatasets` and `ownerId` are also saved to `localStorage` | Until `QueryBuilder` unmounts, which includes opening the dataset panel or loading another query |

## Where new state goes

- Part of the query, needed outside the query builder (the search bar, preview, dataset filter or submit button), or must survive `QueryBuilder` unmounting: the store.
- Only meaningful while interacting with the board, such as drag, hover or scroll, or a reference to a DOM element: the context.
- Used by one component: `useState` in that component.

Keep each value in one place. If both systems need it, the context reads it from the store.

## How they work together

The dependency goes one way: `CohortBuilderProvider` uses the store, and the store knows nothing about the provider.

- **Dragging on the board:** the provider owns the board's dnd-kit `DndContext`. Its handlers work out the new rule tree and save it with the store's `setQueryBuilderJson`, including while the item is still being dragged.
- **Dragging in the "Query Structure" list:** `Hierarchy.tsx` has its own `DndContext`. It keeps its drag state locally and saves to the store only on drop.
- **Adding a rule:** `createAndScroll` runs a function that adds the node, such as the store's `createNewRule`, then sets the new node (or a new group's first rule) as the scroll target. `useScrollToNode` does the scrolling.
- **Hovering:** `useHoverable` shares the highlighted node through `hoveredKey`, so hovering a rule also highlights it in the "Query Structure" list.

Right-click menus are in neither. Rule cards and "Query Structure" items each create their own with `useRightClickMenu`.

## Tests

`MockCohortDiscoveryServiceStore` includes `CohortBuilderProvider`, so components that use the context can be rendered inside it. It replaces the whole store state using a type cast, so TypeScript does not report fields that are missing from the mock or no longer in the store. Update the mock by hand, or pass the field through `overrides`.
