/**
 * Help tab bar – the selected tab's underline is drawn below the tab and
 * stays fully visible. These checks need real browser layout, which Jest's
 * jsdom does not compute. See docs/CONVENTIONS/tab-bar-height.md.
 */
import { routes } from "@/config/routes";

const rectOf = ($el: JQuery<HTMLElement>) => $el[0].getBoundingClientRect();

describe("Help tab bar", () => {
  beforeEach(() => {
    cy.login();
    cy.visit(routes.help());
  });

  it("draws the selected tab's underline below the tab, fully visible", () => {
    cy.contains('[role="tab"]', "Overview Tutorials")
      .should("have.attr", "aria-selected", "true")
      // retried until it passes: MUI places the underline after mounting
      .should(($tab) => {
        const $tabs = $tab.closest(".MuiTabs-root");
        const tab = rectOf($tab);
        const scroller = rectOf($tabs.find(".MuiTabs-scroller"));
        const underline = rectOf($tabs.find(".MuiTabs-indicator"));

        expect(underline.height, "underline height").to.be.greaterThan(0);
        expect(underline.top, "underline starts below the tab").to.be.at.least(
          tab.bottom,
        );
        expect(
          underline.bottom,
          "underline is not clipped by the scroller",
        ).to.be.at.most(scroller.bottom);
      });
  });
});
