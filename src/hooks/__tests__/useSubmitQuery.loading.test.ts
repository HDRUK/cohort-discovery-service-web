import { act, renderHook } from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import submitQuery from "@/actions/query/submitQuery";
import useIsQueryLimitReached from "@/hooks/useIsQueryLimitReached";
import { useNotify } from "@/providers/NotifyProvider";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { useStateManagementStore } from "@/store/stateManagementStore";
import { ApiResponse, CreateQuery } from "@/types/api";
import { RuleLeafType } from "@/types/rules";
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
const push = jest.fn();

const renderReadyToSubmit = () => {
  const queryBuilder = useQueryBuilderStore.getState();
  queryBuilder.setQueryBuilderJson({
    id: "root",
    rules: [
      createRule({
        concept: { concept_id: 1, name: "Diabetes" },
      } as RuleLeafType["rule"]),
    ],
  });
  queryBuilder.setSelectedDatasets(["dataset-1"]);

  return renderHook(() => useSubmitQuery());
};

const isLoading = () => useStateManagementStore.getState().isLoading;

beforeEach(() => {
  useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
  useStateManagementStore.setState(
    useStateManagementStore.getInitialState(),
    true,
  );
  (useRouter as jest.Mock).mockReturnValue({ push });
  (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams());
  (useNotify as jest.Mock).mockReturnValue(jest.fn());
  (useIsQueryLimitReached as jest.Mock).mockReturnValue(false);
});

describe("useSubmitQuery loading state", () => {
  it("disables Run query while a submit is in flight, so it can't be sent twice", async () => {
    let respond: (res: ApiResponse<CreateQuery>) => void = () => {};
    mockSubmitQuery.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    const { result } = renderReadyToSubmit();
    expect(result.current.disabled).toBe(false);

    let submitting: Promise<boolean> = Promise.resolve(true);
    act(() => {
      submitting = result.current.submit();
    });

    expect(result.current.disabled).toBe(true);

    await act(async () => {
      respond({ data: { query_pid: "new-query" } } as ApiResponse<CreateQuery>);
      await submitting;
    });
  });

  it("stays loading after a successful submit until the page navigates away, so Run query can't be clicked during navigation", async () => {
    mockSubmitQuery.mockResolvedValue({
      data: { query_pid: "new-query" },
    } as ApiResponse<CreateQuery>);
    const { result, unmount } = renderReadyToSubmit();

    await act(() => result.current.submit());

    expect(push).toHaveBeenCalled();
    expect(isLoading()).toBe(true);

    unmount();

    expect(isLoading()).toBe(false);
  });

  it("turns loading off when the API rejects the query, so it can be edited and run again", async () => {
    mockSubmitQuery.mockResolvedValue({
      error: { code: QUERY_LIMIT_STATUS, text: "Too many requests" },
    } as ApiResponse<CreateQuery>);
    const { result } = renderReadyToSubmit();

    await act(() => result.current.submit());

    expect(isLoading()).toBe(false);
  });

  it("turns loading off when the submit throws (e.g. a network error), so it can be run again", async () => {
    mockSubmitQuery.mockRejectedValue(new TypeError("fetch failed"));
    const { result } = renderReadyToSubmit();

    await act(async () => {
      await result.current.submit().catch(() => {});
    });

    expect(isLoading()).toBe(false);
  });
});
