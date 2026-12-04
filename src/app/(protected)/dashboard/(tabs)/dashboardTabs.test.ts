import { Query } from "@/types/api";
import {
  buildDashboardTabs,
  parseOpenQueries,
  resultPidFrom,
  resultTab,
} from "./dashboardTabs";

const resultFor = (pid: string) => ({
  label: `Result: ${pid}`,
  loading: false,
});

describe("parseOpenQueries", () => {
  it("splits the open query pids", () => {
    expect(parseOpenQueries("a,b")).toEqual(["a", "b"]);
  });

  it("returns no pids for a missing or empty param", () => {
    expect(parseOpenQueries(null)).toEqual([]);
    expect(parseOpenQueries("")).toEqual([]);
  });
});

describe("resultPidFrom", () => {
  it("reads the pid from a result tab id", () => {
    expect(resultPidFrom("query-result-abc")).toBe("abc");
  });

  it("rejects any other tab id", () => {
    expect(resultPidFrom("collections")).toBeNull();
    expect(resultPidFrom("query-result-")).toBeNull();
  });
});

describe("resultTab", () => {
  // a pid is too long for a tab and means nothing to the user
  it("is loading, with a placeholder label, while the query loads", () => {
    expect(resultTab(undefined)).toEqual({
      label: "Result: Loading…",
      loading: true,
    });
  });

  it("uses the query name once it has loaded", () => {
    const tab = resultTab({ name: "Diabetes cohort" } as Query);

    expect(tab.loading).toBe(false);
    expect(tab.label.trim()).toBe("Result: Diabetes cohort");
  });
});

describe("buildDashboardTabs", () => {
  it("always has the new query and history tabs", () => {
    expect(buildDashboardTabs([], resultFor).map((tab) => tab.id)).toEqual([
      "new-query",
      "query-history",
    ]);
  });

  it("adds a closable tab per open query that keeps the others open", () => {
    const [, , first] = buildDashboardTabs(["a", "b"], resultFor);

    expect(first).toEqual({
      id: "query-result-a",
      label: "Result: a",
      loading: false,
      href: "/dashboard/query-result-a?query=a&open_queries=a,b",
      onCloseHref: "/dashboard/new-query?open_queries=b",
    });
  });
});
