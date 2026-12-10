# Collection health: Cohort query check

The Cohort column on `/admin/collection-health` comes from `buildCohortQueryCheck` in `src/modules/CollectionHealth/health.ts`. It uses two fields from the admin collection list (`GET /api/v1/admin/collections`):

- `last_successful_query`: the newest A-type task a BUNNY answered.
- `last_query`: the newest finished A-type task a BUNNY claimed, whether it succeeded or failed.

Both leave out tasks the API failed before any BUNNY claimed them (a missing table such as specimen, or the backlog limit). Those never reached the collection, so they say nothing about its health. See `docs/ARCHITECTURE/collection-capabilities.md` in the API repo.

| State | Level | Shows |
|---|---|---|
| No successful query ever | fail | "never" |
| `last_query` failed | warn | time since the failure; the detail names the failed task and the last successful one |
| Otherwise | ok | time since the last successful query |

Before `last_query` existed, the check only read `last_successful_query`, so a collection whose newest query failed still showed green with the age of an older success.
