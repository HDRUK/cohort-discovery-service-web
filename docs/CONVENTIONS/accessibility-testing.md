# Accessibility testing

CDS runs automated accessibility checks in its Cypress e2e suite, using [axe-core](https://github.com/dequelabs/axe-core). They were added after an accessibility audit, so that new problems such as unnamed icon buttons fail CI instead of reaching users.

## What is checked

`cy.checkA11yPage()` (in `cypress/support/commands.ts`) loads axe into the page under test and fails if it finds any violation of WCAG 2.0, 2.1 or 2.2 at level A or AA.

The check runs on the main researcher pages, each in its own spec:

| Page | Spec |
| --- | --- |
| New query | `cypress/e2e/dashboard/query-builder.cy.ts` |
| Query history | `cypress/e2e/dashboard/query-history.cy.ts` |
| Term directory | `cypress/e2e/term-directory/term-directory.cy.ts` |
| My definitions | `cypress/e2e/my-definitions/concept-sets.cy.ts` |

Admin and custodian pages are not checked yet.

## Known issues that are skipped

Some issues were found in the audit and accepted for now. The command skips them so they do not fail every spec:

| Skipped | Why |
| --- | --- |
| `color-contrast` rule | Deferred to the redesign, as on the Gateway accessibility statement. Most failures come from `text.secondary` and `success.main` in `branding/theme.ts`. |
| Elements with `role="tablist"` | The top menus (`TopMenu`, `DashboardTabs`, Help) are page links built as ARIA tabs, so their `aria-controls` points at no tab panel. Left as is by decision. |

When one of these is fixed, remove its entry from `A11Y_CONTEXT` or `A11Y_OPTIONS` so the check covers it again.

Other accepted issues are on pages the check does not cover yet: nested buttons in the admin update panels (`nested-interactive`), and links shown by colour only on the standalone-mode Terms and Privacy pages (`link-in-text-block`). Skip their rules for those pages when adding the check there.

## Adding the check to a page

Add a test to the page's spec. Wait for the page's real content first, so axe scans the loaded page rather than a loading state:

```ts
it("should have no detectable accessibility violations on load", () => {
  cy.contains("Test Query One", { timeout: 10000 }).should("be.visible");
  cy.checkA11yPage();
});
```

On failure, the test lists each violation with its rule, impact, description and the selectors of the elements involved. Each one also appears as an `a11y` entry in the Cypress command log.

## Limits

Automated checks find roughly a third of WCAG issues. They do not cover keyboard use, focus order, zoom or how a screen reader reads a page, which need manual testing.

## Why not cypress-axe

`cypress-axe` is the usual plugin for this (Safe People Registry uses it), but its latest version supports Cypress 10 to 15 only, and CDS is on Cypress 16. The command here does the same job with `axe-core` alone. Unlike Safe People Registry's setup, it fails the test on violations rather than only logging them.
