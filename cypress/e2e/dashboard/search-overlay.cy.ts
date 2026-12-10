import { routes } from "@/config/routes";

const searchBar = () => cy.get('input[type="search"]:visible');

describe("Search bar after the collections filter", () => {
  beforeEach(() => {
    cy.login();
    cy.setCookie("queryBuilderGuidanceRead", "true");
    cy.visit(routes.dashboardNewQuery());
  });

  it("leaves the search bar unfocused and the examples closed", () => {
    searchBar().should("have.focus");

    cy.get('[data-testid="filter-datasets-chip"]', { timeout: 15000 }).click();
    cy.contains("button", "Cancel").click();

    cy.focused().should("not.exist");
    cy.get('[data-testid="search-overlay-paper"]').should("not.exist");
  });
});
