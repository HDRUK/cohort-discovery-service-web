/**
 * Dashboard tab bar – opening a query result tab must not change the bar's
 * height. These checks need real browser layout, which Jest's jsdom does not
 * compute. See docs/CONVENTIONS/tab-bar-height.md.
 */
import { routes } from "@/config/routes";
import { TAB_BAR_HEIGHT } from "@/components/TabsShell/TabsShell.styles";
import { QUERY_PID } from "../../support/test-constants";

const RESULT_TAB_LABEL = "Result: Test Query One"; // query.json .data.name

const rectOf = ($el: JQuery<HTMLElement>) => $el[0].getBoundingClientRect();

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
});
