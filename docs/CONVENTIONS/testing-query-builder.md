# Testing the query builder

How to write unit tests for the query builder store, the hooks built on it, and the rule components.

## Store tests: use the real store

Test `useQueryBuilderStore` directly, without rendering anything. Reset it before each test so state does not leak between tests:

```ts
beforeEach(() => {
  useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
});
```

`setQueryBuilderJson` validates the tree, rebuilds the board index, drops selections for nodes that no longer exist and recomputes `errors`. Test those effects through the store rather than mocking `validateRuleTree`, so a change to any step is caught.

Validation depends on feature flags (`constrain-for-bunny-v1`, `query-builder-allow-nested-groups`, `query-builder-use-demographic-rule`). Set them with `useFeatureFlagsStore.setState({ flags })`, as `queryBuilderStore.demographics.test.ts` does.

`getQueryFromText` calls the parse-query Route Handler through `routePost`. Mock `@/lib/routeFetch` and resolve it with `{ data: JSON.stringify(query) }`.

## Hook tests: real store, mocked edges

Hooks such as `useSubmitQuery` read the real store, so set the query and datasets through the store and render the hook with `renderHook`. Mock only what leaves the browser or needs Next.js: `next/navigation`, the server action (`@/actions/query/submitQuery`), `useNotify` and session-based hooks like `useIsQueryLimitReached`.

Update the store inside `act()` after rendering. Otherwise the hook has not re-rendered and its callbacks still hold the old state.

## Component tests: `MockCohortDiscoveryServiceStore`

Rule components (`Rule`, `RuleMultiConcept`, ...) are rendered inside `CloseGuardProvider` and `MockCohortDiscoveryServiceStore`. The mock store replaces the whole query builder state, and its `setQueryBuilderJson` only validates. Pass a `jest.fn()` as `setQueryBuilderJson` and assert on the query the component writes back.

When a component depends on state that only the real store builds, pass the real store's functions instead: `overrides={{ queryBuilder: useQueryBuilderStore.getInitialState() }}`, then set the query through the real `setQueryBuilderJson` and assert on the stored query. `Guidance.test.tsx` does this, as "Convert to group" is enabled or disabled using the board index that the real `setQueryBuilderJson` rebuilds.

Guidance content is MDX, which Jest can't load, so `Guidance.test.tsx` mocks those files with stand-ins that render the same buttons. A test in that file checks the real MDX files still contain the buttons, labels and conditions the stand-ins copy, so update both together.

## Pure helpers

Tree helpers in `src/utils/rules.ts` are tested in `src/utils/__tests__/rules.test.ts` with small hand-built trees (`makeLeaf`, `makeGroup`). Validation reasons only reach the root from its direct children: an error inside a group's group stays on that node, so assert on the node itself.

## Checking a test can fail

Before relying on a new test, break the behaviour it covers in the source (for example, return early or flip a condition), check that the test fails, then restore the file.
