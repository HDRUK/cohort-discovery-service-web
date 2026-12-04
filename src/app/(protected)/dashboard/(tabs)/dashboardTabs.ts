import { TabType } from "@/components/TabsShell";
import { routes } from "@/config/routes";
import { Query } from "@/types/api";
import { getQueryName } from "@/utils/query";
import { capVarChar } from "@/utils/string";

const RESULT_TAB_PREFIX = "query-result-";
const RESULT_LABEL_MAX_LENGTH = 30;
const RESULT_LABEL_LOADING = "Loading…";

export type DashboardTab = Omit<TabType, "page">;

export const parseOpenQueries = (value: string | null | undefined): string[] =>
  (value ?? "").split(",").filter(Boolean);

export const resultTabId = (pid: string): string =>
  `${RESULT_TAB_PREFIX}${pid}`;

export const resultPidFrom = (tabId: string): string | null =>
  tabId.startsWith(RESULT_TAB_PREFIX)
    ? tabId.slice(RESULT_TAB_PREFIX.length) || null
    : null;

export type ResultTab = Required<Pick<DashboardTab, "label" | "loading">>;

export const resultTab = (query: Query | undefined): ResultTab =>
  query
    ? {
        label: `Result: ${capVarChar(getQueryName(query), RESULT_LABEL_MAX_LENGTH, true)}`,
        loading: false,
      }
    : { label: `Result: ${RESULT_LABEL_LOADING}`, loading: true };

export const buildDashboardTabs = (
  openQueries: string[],
  resultFor: (pid: string) => ResultTab,
): DashboardTab[] => [
  {
    id: "new-query",
    label: "New Query",
    href: routes.dashboardNewQuery(openQueries),
  },
  {
    id: "query-history",
    label: "Query History",
    href: routes.dashboardHistory(openQueries),
  },
  ...openQueries.map((pid) => ({
    id: resultTabId(pid),
    ...resultFor(pid),
    href: routes.dashboardQueryResult(pid, openQueries),
    onCloseHref: routes.dashboardNewQuery(
      openQueries.filter((openPid) => openPid !== pid),
    ),
  })),
];
