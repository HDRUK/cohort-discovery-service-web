import { routes } from "@/config/routes";

const searchBar = () => cy.get('input[type="search"]:visible');
const overlay = () => cy.get('[data-testid="search-overlay-paper"]');

describe("Search examples overlay", () => {
  beforeEach(() => {
    cy.login();
    cy.setCookie("queryBuilderGuidanceRead", "true");
    cy.visit(routes.dashboardNewQuery());
  });

  it("opens directly under the search bar after closing the collections filter", () => {
    searchBar().should("have.focus");

    cy.get('[data-testid="filter-datasets-chip"]', { timeout: 15000 }).click();
    cy.contains("button", "Cancel").click();

    searchBar().should("have.focus");
    overlay().should("be.visible").and("contain.text", "Query Examples");

    searchBar().then(($input) => {
      overlay().should(($overlay) => {
        const inputBottom = $input[0].getBoundingClientRect().bottom;
        const overlayTop = $overlay[0].getBoundingClientRect().top;

        expect(overlayTop).to.be.at.least(inputBottom);
        expect(overlayTop - inputBottom).to.be.at.most(16);
      });
    });
  });
});
