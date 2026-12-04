/**
 * Dashboard tab bar – opening a query result tab must not change the bar's
 * height. These checks need real browser layout, which Jest's jsdom does not
 * compute. See docs/CONVENTIONS/tab-bar-height.md.
 */
import { routes } from "@/config/routes";
import { TAB_BAR_HEIGHT } from "@/components/TabsShell/TabsShell.styles";
import { QUERY_PID } from "../../support/test-constants";

const RESULT_TAB_LABEL = "Result: Test Query One"; // query.json .data.name

// the client fetch behind a result tab's label
const QUERY_API = { method: "GET", pathname: routes.api.query(QUERY_PID) };

// wide letters and spaces, so a label that is allowed to wrap will wrap
const WIDE_QUERY_NAME = "WWWWW WWWWW WWWWW WWWWW WWWWW WWWWW";

const rectOf = ($el: JQuery<HTMLElement>) => $el[0].getBoundingClientRect();

// a label is one line when it is less than two lines tall
const expectOneLineLabel = ($tab: JQuery<HTMLElement>) => {
  const $label = $tab.find(".MuiTypography-root").first();
  const lineHeight = parseFloat(getComputedStyle($label[0]).lineHeight);

  expect(rectOf($label).height, "label height").to.be.lessThan(2 * lineHeight);
};

// the dashboard's own tab bar, not the TopMenu bar above it
const dashboardTabBar = () =>
  cy.contains('[role="tab"]', "New Query").closest(".MuiTabs-root");

const expectTabBarHeight = () =>
  dashboardTabBar().should(($tabs) => {
    expect(rectOf($tabs).height, "tab bar height").to.equal(TAB_BAR_HEIGHT);
    $tabs.find('[role="tab"]').each((_, tab) => {
      expect(
        tab.getBoundingClientRect().height,
        `height of tab "${tab.textContent}"`,
      ).to.equal(TAB_BAR_HEIGHT);
    });
  });

describe("Dashboard tab bar", () => {
  beforeEach(() => {
    cy.login();
  });

  it("is TAB_BAR_HEIGHT tall with no result tabs open", () => {
    cy.visit(routes.dashboardNewQuery());
    expectTabBarHeight();
  });

  it("stays TAB_BAR_HEIGHT tall with a result tab open", () => {
    cy.visit(routes.dashboardQueryResult(QUERY_PID, [QUERY_PID]));
    // the label starts as the pid and changes once the query loads
    cy.contains('[role="tab"]', RESULT_TAB_LABEL).should("be.visible");
    expectTabBarHeight();
  });

  it("fits the result tab's close button inside the tab", () => {
    cy.visit(routes.dashboardQueryResult(QUERY_PID, [QUERY_PID]));
    cy.contains('[role="tab"]', RESULT_TAB_LABEL).should(($tab) => {
      const tab = rectOf($tab);
      const close = rectOf($tab.find("button"));

      expect(close.top, "close button top").to.be.at.least(tab.top);
      expect(close.bottom, "close button bottom").to.be.at.most(tab.bottom);
    });
  });

  it("shows a busy, one-line placeholder while the result tab's query loads", () => {
    cy.intercept(QUERY_API, (req) => {
      req.on("response", (res) => {
        res.setDelay(2000);
      });
    }).as("query");

    cy.visit(routes.dashboardQueryResult(QUERY_PID, [QUERY_PID]));
    cy.get('[role="tab"][aria-busy="true"]').should(($tab) => {
      expectOneLineLabel($tab);
      expect(rectOf($tab).height, "busy tab height").to.equal(TAB_BAR_HEIGHT);
    });

    cy.wait("@query");
    // one callback: a `have.attr` assertion would pass the attribute's value,
    // not the tab, on to the next assertion
    cy.contains('[role="tab"]', RESULT_TAB_LABEL).should(($tab) => {
      expect($tab, "tab once loaded").not.to.have.attr("aria-busy");
      expectOneLineLabel($tab);
    });
  });

  it("keeps a long query name on one line with its close button in view", () => {
    cy.intercept(QUERY_API, (req) => {
      req.continue((res) => {
        res.body.data.name = WIDE_QUERY_NAME;
      });
    });

    cy.visit(routes.dashboardQueryResult(QUERY_PID, [QUERY_PID]));
    cy.contains('[role="tab"]', "Result: WWWWW").should(($tab) => {
      expectOneLineLabel($tab);

      const tab = rectOf($tab);
      const close = rectOf($tab.find("button"));
      expect(close.right, "close button right edge").to.be.at.most(tab.right);
    });
    expectTabBarHeight();
  });
});
