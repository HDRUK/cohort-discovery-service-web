# Accessibility testing

CDS runs automated accessibility checks in its Cypress e2e suite, using [cypress-axe](https://github.com/component-driven/cypress-axe) and [axe-core](https://github.com/dequelabs/axe-core). They were added after an accessibility audit, so that new problems such as unnamed icon buttons show up in CI output.

## What is checked

`cy.checkA11yPage()` (in `cypress/support/commands.ts`) loads axe into the page under test and logs any violation of WCAG 2.0, 2.1 or 2.2 at level A or AA. For now it only logs, so violations do not fail the test.

The check runs on the main researcher pages, each in its own spec:

| Page | Spec |
| --- | --- |
| New query | `cypress/e2e/dashboard/query-builder.cy.ts` |
| Query history | `cypress/e2e/dashboard/query-history.cy.ts` |
| Term directory | `cypress/e2e/term-directory/term-directory.cy.ts` |
| My definitions | `cypress/e2e/my-definitions/concept-sets.cy.ts` |

Admin and custodian pages are not checked yet.

## Known issues that are skipped

Some issues were found in the audit and accepted for now. The command skips them so they are not logged on every spec:

| Skipped | Why |
| --- | --- |
| `color-contrast` rule | Deferred to the redesign, as on the Gateway accessibility statement. `text.secondary` and `success` in `branding/theme.ts`, which caused most failures, now use the CDS design tokens. The rest, including `primary.main`, are left for the redesign. |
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

Violations are printed to the terminal, and so the CI output, in the same format as Safe People Registry: a count, a table of each rule with its impact, description and number of elements, then each element's selector and HTML.

## Finding the results

The check runs in the "Cypress E2E" job (`.github/workflows/e2e.yml`): on PRs once they are out of draft, on pushes to `dev`, and nightly on `dev`.

Since violations do not fail the test, the PR still shows a passing check, so look at the log on PRs that change UI on the checked pages:

1. Open the PR's "Cypress E2E" check, then the "Run Cypress tests" step.
2. Search for `violations detected` (or `violation detected` for one). No match means none were found. Searching for just `accessibility violation` also matches the test names, so it always finds something.

Or, from the terminal on the PR's branch:

```bash
gh run view $(gh run list --workflow e2e.yml --branch "$(git branch --show-current)" -L 1 --json databaseId -q '.[0].databaseId') --log | grep -E -A20 "accessibility violations? detected"
```

## Limits

Automated checks find roughly a third of WCAG issues. They do not cover keyboard use, focus order, zoom or how a screen reader reads a page, which need manual testing. For keyboard focus, see [Keyboard focus](keyboard-focus.md).

## cypress-axe and Cypress 16

The latest `cypress-axe` (1.7.0) lists Cypress 10 to 15 as its supported versions, and CDS is on Cypress 16. An `overrides` entry in `package.json` lets npm install it anyway. As it is a dev-only dependency, the worst case is broken tests rather than anything affecting the live app. Remove the override once `cypress-axe` supports Cypress 16.
