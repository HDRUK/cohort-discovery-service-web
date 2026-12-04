# Loading states: reloads, skeletons and flashes

Why some screens load twice or flash a skeleton, and what to do about it. Written for DP-1297 (the app loading twice after Gateway sign-in). Behaviour checked against Next 16.4.6.

## A `redirect()` inside Suspense reloads the whole page

Every sign-in lands on `/`: the Gateway return URL in `NEXT_PUBLIC_LOGIN_URL`, the SSO callback and the standalone login default. `/` used to be a page whose only job was `redirect(routes.dashboardNewQuery())`.

Under `(protected)`, every page renders inside the layout's `<Suspense>` around `SessionGate`. By the time a page runs, the response has already started as a 200 with the static shell, so `redirect()` can't send a 307. Instead Next:

1. puts `NEXT_REDIRECT;replace;/dashboard/new-query;307` in the RSC stream, and
2. adds `<meta id="__next-page-redirect" http-equiv="refresh" content="1;url=/dashboard/new-query">` to the HTML (`next/dist/server/app-render/make-get-server-inserted-html.js`).

When the client router handles the redirect, it finds that meta tag and does a **hard navigation**, which is a full page load (`next/dist/client/components/router-reducer/reducers/navigate-reducer.js`, "Handles case where `<meta http-equiv="refresh">` tag is present"). If hydration is slow, the meta refresh fires after one second anyway.

So the user saw `/`'s shell, then the session loading and the header and top menu appearing, then a reload of `/dashboard/new-query` that showed the shell, ran the session reads and rendered the page all over again. The session reads (`getMe` and four others) also ran twice against Laravel.

**Rule:** a route that only redirects goes in `next.config.ts` `redirects()`, which answers with a 307 before anything renders. Don't write a page under `(protected)` whose job is `redirect()`. `/`, `/dashboard`, `/admin`, `/help` and `/custodian-admin/[custodianPid]` are all config redirects now, covered by `cypress/e2e/auth/redirect-only-routes.cy.ts`.

Soft navigations to a redirecting page are fine: the redirect arrives in the RSC payload, with no meta tag. The cost only shows on a hard load (sign-in, a bookmark, a pasted or Gateway link).

`requireSession()` still redirects inside Suspense. That's acceptable because its targets (logout, login, the 403 page) are full page loads anyway.

### Follow-up: `/custodian-admin?external_id=…`

`custodian-admin/page.tsx` looks up the custodian by `external_id` before redirecting, so it can't be a config redirect. It still streams its redirect and causes a full reload. It also points at `routes.teamHome(pid)`, which is one more 307 to the hosts tab. If Gateway deep links to it matter, options are:

- point it at `routes.teamHosts(pid)` to drop the extra hop;
- move the lookup into a GET Route Handler wrapped in `withSession` that answers with a 307, and link there instead.

## Layered skeletons on a hard load

On a hard load of any protected page the user sees, in order:

1. **The static shell.** The header with its logo and a skeleton where the avatar and name go, and the top menu with the tabs that don't need the user (Cohort Discovery, Help, Term Directory) plus one skeleton tab where the custodian, My Account and Admin tabs will go. `main` holds `PageLoader`, a white spinner that fades in after 300ms, so a fast load shows nothing there at all.
2. **The session resolves.** The avatar, name and the user's tabs fill in where the skeletons were, and the page's own fallbacks replace `PageLoader`. On the dashboard that's an empty tab-bar box and `<Skeleton height={600} />`.
3. **The page's data arrives.** Its content replaces those fallbacks.

### App chrome doesn't suspend

The header and top menu used to suspend on the session promise. Each had a `<Suspense>` fallback in `AppShell`: a signed-out copy of the header and a single 40px bar. When the session resolved, React swapped the fallback for a new tree, so the whole header, logo `<img>` included, was thrown away and mounted again. That remount was the logo flash, and the signed-out fallback meant the user area changed content rather than filling in.

Chrome that needs session data now reads it with `useSessionUserState()` (`src/contexts/SessionDataContext.tsx`), which returns `{ user, isPending }` and never suspends. It passes the session promise through `useDeferredValue` with a pending marker as the initial value:

- **On the server,** React returns the initial value (`react-dom-server` `useDeferredValue`), so the chrome renders into the static shell in its pending state.
- **On the client,** React re-renders in the background with the real promise and keeps the pending UI while that render waits. It then updates the same tree in place, so the logo `<img>` is never remounted.
- **After `router.refresh()`,** which creates a new session promise, the previous user stays on screen until the new one arrives, rather than dropping back to pending.

The pending states:

- **`HdrukHeaderBar`** passes `accountLoading={isPending}` to `@hdruk/ui`'s `Header`, which draws a 36px circle and a name bar where the avatar and name go.
- **`DefaultHeaderBar`** draws the same shapes itself.
- **`TopMenuTabs`** adds `TOP_MENU_PLACEHOLDER_TAB` (`src/components/TopMenu/topMenuSelection.ts`), a `TabsShell` tab with `loading: true`, so its label is a skeleton. `currentTopMenuTab` selects it when the path belongs to a tab that hasn't loaded yet (`/admin`, `/custodian-admin/…`), so Cohort Discovery isn't highlighted and then dropped.

The top menu still needs one `<Suspense>`, for the path rather than the session. `usePathname()` is URL data, so on a route with a dynamic segment (`/admin/collection-health/[pid]`) it isn't known when the shell is prerendered. `TopMenu` reads the path and renders `TopMenuTabs`. `AppShell` wraps `TopMenu` in `<Suspense fallback={<TopMenuTabs pathname={null} />}>`, so the fallback is the same tabs with the placeholder selected. On static routes the path is known at build time and the fallback is never used.

Use `useSessionUserState()` for anything in the app chrome, which sits outside the page's Suspense boundaries. Page content keeps `useSessionData()`/`useSessionUser()` inside Suspense, with fallbacks shaped like the content.

If the `hdruk-uk-theme` flag is off on the server, the header still changes from the HDR UK header to the default one once flags load. That's because flags reach `featureFlagsStore` from an effect in `ProtectedPage` (T5, DP-1103). The flag defaults to on, so this only shows when it's switched off.

### What's left

The gate's fallback is a spinner rather than a skeleton. One fallback stands in for every protected page before we know which page it is, so no skeleton shape would match. It used to be `SkeletonFull`, whose 11% black is invisible on `main`'s blue background, which left an empty blue area. The page's own fallbacks still follow it. Ways to make that hand-over smoother:

- **A fallback should look like what replaces it.** Make page fallbacks match the loaded layout: the tab bar's height, the table's no-data state. `docs/CONVENTIONS/table-skeleton-layout.md` (DP-1264) does this for table rows. The section tab bars (dashboard, admin, custodian) are the next candidates.
- **Fewer nested boundaries on a first load.** `PageLoader` exists because every page waits for `SessionGate`. A larger change would render `children` beside the gate rather than inside it, so a page's own shell shows straight away. The page's reads already call `requireSession()` themselves, and Laravel enforces access. The catch is that the 403, user-not-found and session-ended screens would have to replace the page from the client. This isn't planned; it's here as the option that removes step 1's generic loader.

## Skeletons on client navigation

With `partialPrefetching`, a `<Link>` prefetches the destination's App Shell. According to `node_modules/next/dist/docs/01-app/02-guides/optimizing-prefetching.md` ("Include session data in the shell"), reads behind `cookies()` or `'use cache: private'` that don't depend on the URL are already in that shell. Section layout reads, for example, are ready on click and don't flash.

What still flashes is content keyed on `searchParams`, such as the admin and custodian tab lists. URL data can't be in the shared shell, so the table's Suspense fallback shows until the list streams in. Ways to avoid it:

- **`<Link prefetch={true}>` on the links into those tabs.** A per-link prefetch resolves cached content that depends on the link's URL before the click. Our list readers are `'use cache: private'`, so the first page of the list can be ready on navigation. Each visible link with `prefetch={true}` makes a server call, and so can a Laravel call, so use it only on the tab bars, not on every row link. Count the extra calls when measuring.
- **Keep `stale` at five minutes or more** (`LIST_CACHE_LIFE`), so revisiting a tab comes from the router cache with no skeleton at all.

## Measure on a production build

`next dev` re-renders layouts on every navigation, never prefetches and keys its private cache differently, so it always shows more skeletons than production. Judge flashes on `npm run build && npm start`, with DevTools "Disable cache" off. Throttling the network in DevTools makes each stage easier to see.
