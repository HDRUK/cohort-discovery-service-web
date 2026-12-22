# Server actions must check the session

Every export of a `"use server"` file is a public POST endpoint, so each server action in `src/actions/` must call `requireSession()` before it does anything else (see `src/actions/README.md`).

`src/actions/__tests__/requireSession.test.ts` enforces this. It finds every action file in `src/actions/`, makes `requireSession()` throw, calls each action's default export and checks that:

- the file exports nothing else, as any other export would be a public endpoint this test doesn't call (move shared steps to `src/server/mutations/`),
- the action fails with the "no session" error, and
- none of `apiGet`, `apiPost`, `apiPut` or `apiDelete` was called.

New action files are picked up automatically, so there is nothing to register.

This only checks that someone is signed in. Whether they're allowed to do what the action asks (for example, admin-only changes) is decided by the API for each endpoint, so it isn't covered here.

## If the test fails for a new action

- **"no session" not thrown, or an API call made:** the action calls the API, or reads its input, before `requireSession()`. Move `requireSession()` to the top of the action.
- **"Cannot destructure property ..." or a similar `TypeError`:** the test calls each action with four empty objects (`action({}, {}, {}, {})`). An action with more destructured parameters than that, or with nested destructuring in its signature, can crash before its body runs. Destructure inside the body, after `requireSession()`, instead.

## Actions without a session

Signing in (`standalone/standaloneSignIn.ts`) is how a session starts, so it is the only action excluded from the test. Exclude another action only if it has to work for signed-out users, and add the reason next to the exclusion.
