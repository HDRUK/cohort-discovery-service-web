# Age rule and demographic rule

The query builder has two ways to add an age condition:

- **Age rule:** an age-filter node inside a group. Used when the `query-builder-use-demographic-rule` flag is off, for example in standalone deployments that don't turn it on.
- **Demographic rule:** a `demographics` block on the query, added from the demographics panel. Used when the flag is on.

Only one should be offered at a time. Every place that can add an age rule checks `queryBuilderUseDemographicRule` from `useFeatures` and hides itself when it is on:

| Entry point | File |
| --- | --- |
| "Add age rule" in the query builder's add menu | `src/providers/CohortBuilderProvider.tsx` (`actions`) |
| "Add Age Rule" in a group's right-click menu | `src/hooks/useNodeActions.ts` |
| "Add new age rule to group" in the group guidance panel | `src/modules/Guidance/Guidance.tsx` (`AddNewAgeFilterButton` in `makeGroupComponents`), used by `src/content/guidance/queryBuilder/group.mdx` |

A new way to add an age rule needs the same check.
