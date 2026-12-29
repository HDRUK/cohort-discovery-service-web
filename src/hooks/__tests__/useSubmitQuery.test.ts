import { act, renderHook } from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import submitQuery from "@/actions/query/submitQuery";
import useIsQueryLimitReached from "@/hooks/useIsQueryLimitReached";
import { useNotify } from "@/providers/NotifyProvider";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { CreateQuery, ApiResponse } from "@/types/api";
import { RuleGroupType, RuleLeafType } from "@/types/rules";
import { QUERY_LIMIT_REACHED_MESSAGE } from "@/utils/queryErrors";
import { QUERY_LIMIT_STATUS } from "@/utils/queryLimit";
import { createRule } from "@/utils/rules";
import useSubmitQuery from "../useSubmitQuery";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));
jest.mock("@/actions/query/submitQuery", () => jest.fn());
jest.mock("@/hooks/useIsQueryLimitReached", () => jest.fn());
jest.mock("@/providers/NotifyProvider", () => ({ useNotify: jest.fn() }));

const mockSubmitQuery = submitQuery as jest.MockedFunction<typeof submitQuery>;
const mockLimitReached = useIsQueryLimitReached as jest.MockedFunction<
  typeof useIsQueryLimitReached
>;
const push = jest.fn();
const notify = jest.fn();

const validQuery: RuleGroupType = {
  id: "root",
  rules: [
    createRule({
      concept: { concept_id: 1, name: "Diabetes" },
    } as RuleLeafType["rule"]),
  ],
};

const setUp = ({
  query = validQuery,
  datasets = ["dataset-1"],
  limitReached = false,
  openQueries = null as string | null,
} = {}) => {
  mockLimitReached.mockReturnValue(limitReached);
  (useSearchParams as jest.Mock).mockReturnValue(
    new URLSearchParams(openQueries ? { open_queries: openQueries } : {}),
  );

  const store = useQueryBuilderStore.getState();
  store.setQueryBuilderJson(query);
  store.setSelectedDatasets(datasets);

  return renderHook(() => useSubmitQuery()).result;
};

beforeEach(() => {
  useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
  (useRouter as jest.Mock).mockReturnValue({ push });
  (useNotify as jest.Mock).mockReturnValue(notify);
});

describe("useSubmitQuery", () => {
  describe("whether Run query is enabled", () => {
    it("is enabled for a valid query with a dataset selected", () => {
      expect(setUp().current.disabled).toBe(false);
    });

    it("is disabled with no dataset selected", () => {
      expect(setUp({ datasets: [] }).current.disabled).toBe(true);
    });

    it("is disabled while the query has errors", () => {
      const invalid = { id: "root", rules: [createRule()] };

      expect(setUp({ query: invalid }).current.disabled).toBe(true);
    });

    it("is disabled once the monthly query limit is reached, and says why", () => {
      const { disabled, disabledReason } = setUp({ limitReached: true })
        .current;

      expect(disabled).toBe(true);
      expect(disabledReason).toBe(QUERY_LIMIT_REACHED_MESSAGE);
    });
  });

  describe("submit", () => {
    const succeed = (query_pid: string) =>
      mockSubmitQuery.mockResolvedValue({
        data: { query_pid },
      } as ApiResponse<CreateQuery>);

    it("sends the query, name and selected datasets", async () => {
      succeed("new-query");
      const result = setUp();
      act(() => useQueryBuilderStore.getState().setQueryName("Diabetics"));

      await act(() => result.current.submit());

      expect(mockSubmitQuery).toHaveBeenCalledWith(
        expect.objectContaining({ id: "root" }),
        "Diabetics",
        ["dataset-1"],
      );
    });

    it("sends no name when the query is unnamed", async () => {
      succeed("new-query");
      const result = setUp();

      await act(() => result.current.submit());

      expect(mockSubmitQuery.mock.calls[0][1]).toBeNull();
    });

    it("opens the new result next to the queries that were already open", async () => {
      succeed("new-query");
      const result = setUp({ openQueries: "q1,q2" });

      let submitted: boolean | undefined;
      await act(async () => {
        submitted = await result.current.submit();
      });

      expect(submitted).toBe(true);
      const url = push.mock.calls[0][0] as string;
      expect(url).toContain("query=new-query");
      expect(url).toContain("open_queries=q1,q2,new-query");
    });

    it("does not add an empty entry when no queries were open", async () => {
      succeed("new-query");
      const result = setUp();

      await act(() => result.current.submit());

      expect(push.mock.calls[0][0]).toContain("open_queries=new-query");
      expect(push.mock.calls[0][0]).not.toContain("open_queries=,");
    });

    it("stays on the page and explains when the API refuses because the limit is reached", async () => {
      mockSubmitQuery.mockResolvedValue({
        error: { code: QUERY_LIMIT_STATUS, text: "Too many requests" },
      } as ApiResponse<CreateQuery>);
      const result = setUp();

      let submitted: boolean | undefined;
      await act(async () => {
        submitted = await result.current.submit();
      });

      expect(submitted).toBe(false);
      expect(push).not.toHaveBeenCalled();
      expect(notify).toHaveBeenCalledWith(
        expect.objectContaining({
          message: QUERY_LIMIT_REACHED_MESSAGE,
          severity: "error",
        }),
      );
    });
  });
});
