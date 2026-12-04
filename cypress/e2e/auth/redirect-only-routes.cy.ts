import { routes } from "@/config/routes";

const CUSTODIAN_PID = "custodian-pid";

const REDIRECTS = [
  { from: routes.home, to: routes.dashboardNewQuery() },
  { from: routes.admin, to: routes.adminWorkgroups },
  { from: routes.help(), to: routes.help("overview") },
  {
    from: routes.teamHome(CUSTODIAN_PID),
    to: routes.teamHosts(CUSTODIAN_PID),
  },
];

describe("Redirect-only routes", () => {
  beforeEach(() => cy.login("admin"));

  REDIRECTS.forEach(({ from, to }) => {
    it(`answers ${from} with a 307 to ${to} before rendering`, () => {
      cy.request({ url: from, followRedirect: false, failOnStatusCode: false })
        .then((response) => {
          expect(response.status).to.eq(307);
          const location = new URL(
            response.headers["location"] as string,
            Cypress.config("baseUrl") ?? undefined,
          );
          expect(`${location.pathname}${location.search}`).to.eq(to);
        });
    });
  });
});
