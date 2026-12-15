# Query History search

The search box on the Query History table (`QueriesTable`) finds queries by their name or by the concepts shown in their translated text, so "type 2 diabetes" finds a query shown as "People who were diagnosed with Type 2 diabetes mellitus" even when its name is a UUID.

## Data flow

- The search box (`Table` `searchProps` → `ControlledSearchBox`) writes `search_term` to the URL.
- `buildQueryHistoryParams` (`src/utils/params.ts`) forwards it to the API as `search_term`. It used to send `name[]`, which only matched the query name.
- In the browser, `QueriesTable` calls `GET /api/queries`, whose handler rebuilds the params with `parseQueryListParams` (`src/utils/routeParams.ts`). That allowlist reads `search_term` and drops `name[]`.
- The API (`GET /api/v1/queries?search_term=`) matches the name or any concept name in the definition, ignoring case. See `docs/ARCHITECTURE/query-search.md` in `cohort-discovery-service-api`.

## Limits

- Only concept names are searched, not the words `queryToText` adds around them ("People who were diagnosed with"), so typing the whole sentence will not match.
- This depends on the API accepting `search_term`. Against an API without it, the term is ignored and the table shows every query.
