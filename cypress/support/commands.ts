/// <reference types="cypress" />
import type { AxeResults, ContextObject, Result, RunOptions } from "axe-core";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /**
       * Seed the auth JWT cookie for the given role without driving the login UI.
       * @param role  - "user" | "admin" (default "user")
       * @param opts  - optional overrides forwarded to the generateToken task
       */
      login(
        role?: "user" | "admin",
        opts?: {
          isAdmin?: boolean;
          custodianPid?: string;
          disabledFeatures?: string[];
        }
      ): Chainable<void>;

      /** Remove the auth cookie, simulating a logged-out state. */
      logout(): Chainable<void>;

      hydrated(): Chainable<JQuery<HTMLElement>>;

      /**
       * Run axe against the current page and fail on any WCAG 2.2 A/AA
       * violation, except the known issues listed in A11Y_CONTEXT and
       * A11Y_OPTIONS. See docs/CONVENTIONS/accessibility-testing.md.
       */
      checkA11yPage(): Chainable<void>;
    }
  }

  interface Window {
    /** Added to the page under test by checkA11yPage. */
    axe: typeof import("axe-core");
  }
}

Cypress.Commands.add(
  "login",
  (
    role = "user",
    opts: {
      isAdmin?: boolean;
      custodianPid?: string;
      disabledFeatures?: string[];
    } = {},
  ) => {
    cy.task("generateToken", {
      role,
      isAdmin: opts.isAdmin ?? role === "admin",
      custodianPid: opts.custodianPid,
      disabledFeatures: opts.disabledFeatures,
    }).then((token) => {
      // Cookie name matches ACCESS_TOKEN_NAME default ("token").
      // domain must be explicit so the cookie is sent on the very first
      // cy.visit() call, before any page has been loaded in this spec.
      cy.setCookie("token", token as string, {
        domain: "localhost",
        path: "/",
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      });
    });
  },
);

Cypress.Commands.add("logout", () => {
  cy.clearCookie("token");
});

const REACT_PROPS_KEY_PREFIX = "__reactProps$";

Cypress.Commands.add(
  "hydrated",
  { prevSubject: "element" },
  (subject: JQuery<HTMLElement>) =>
    cy.wrap(subject).should(($el) => {
      expect(
        Object.keys($el[0]).some((key) =>
          key.startsWith(REACT_PROPS_KEY_PREFIX),
        ),
        "element hydrated by React",
      ).to.equal(true);
    }),
);

// Known issues accepted in the accessibility audit. Each one is
// skipped here so it does not fail every spec; remove an entry once fixed.
const A11Y_CONTEXT: ContextObject = {
  // The top menus are page links built as ARIA tabs, so their
  // aria-controls point at no tab panel. Left as is by decision.
  exclude: [['[role="tablist"]']],
};

const A11Y_OPTIONS: RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
  rules: {
    // Deferred to the redesign, as on the Gateway accessibility statement.
    "color-contrast": { enabled: false },
  },
};

const describeViolation = ({ id, impact, help, nodes }: Result) =>
  `${id} (${impact}): ${help} at ${nodes
    .map((node) => node.target.join(" "))
    .join(", ")}`;

Cypress.Commands.add("checkA11yPage", () => {
  cy.readFile("node_modules/axe-core/axe.min.js", { log: false }).then(
    (axeSource: string) => {
      cy.window({ log: false })
        .then((win) => {
          // Running axe-core's script adds `axe` to the page's window.
          win.eval(axeSource);
          return win.axe.run(A11Y_CONTEXT, A11Y_OPTIONS);
        })
        .then((results: AxeResults) => {
          const violations = results.violations.map(describeViolation);
          violations.forEach((message) =>
            Cypress.log({ name: "a11y", message }),
          );
          expect(violations, "accessibility violations").to.deep.equal([]);
        });
    },
  );
});

export {};
