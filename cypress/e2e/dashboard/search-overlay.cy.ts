import { routes } from "@/config/routes";

const searchBar = () => cy.get('input[type="search"]:visible');
const filterChip = () =>
  cy.get('[data-testid="filter-datasets-chip"]', { timeout: 15000 });

describe("Search bar after the collections filter", () => {
  beforeEach(() => {
    cy.login();
    cy.setCookie("queryBuilderGuidanceRead", "true");
    cy.visit(routes.dashboardNewQuery());
  });

  it("returns focus to the filter chip and keeps the examples closed", () => {
    searchBar().should("have.focus");

    filterChip().click();
    cy.contains("button", "Cancel").click();

    filterChip().should("have.focus");
    searchBar().should("not.have.focus");
    cy.get('[data-testid="search-overlay-paper"]').should("not.exist");
  });
});
