/**
 * Query History tab – lists past queries, allows re-running them.
 */
import { routes } from "@/config/routes";

describe("Query History", () => {
  beforeEach(() => {
    cy.login();
    cy.visit(routes.dashboardHistory());
  });

  it("renders the query history page without errors", () => {
    cy.contains("Internal Server Error").should("not.exist");
    cy.contains(/query history/i).should("be.visible");
  });

  // Checked with the table filled, so its rows and actions are scanned too.
  it("has no new accessibility violations", () => {
    cy.contains("Test Query One", { timeout: 10000 }).should("be.visible");
    cy.checkA11yPage();
  });

  it("displays past queries from the API", () => {
    // The history table should list query names from the fixture
    cy.contains("Test Query One", { timeout: 10000 }).should("be.visible");
  });

  it("displays the second query in the list", () => {
    cy.contains("Test Query Two", { timeout: 10000 }).should("be.visible");
  });

  it("shows query creation dates", () => {
    cy.contains(/2025/i).should("be.visible");
  });
});
