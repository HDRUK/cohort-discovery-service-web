import { DEFAULT_QUERY, useQueryBuilderStore } from "@/store/queryBuilderStore";
import { useStateManagementStore } from "@/store/stateManagementStore";
import { createRule } from "@/utils/rules";

const store = () => useStateManagementStore.getState();

beforeEach(() => {
  useStateManagementStore.setState(
    useStateManagementStore.getInitialState(),
    true,
  );
});

describe("stateManagementStore", () => {
  it("setIsLoading updates isLoading, which Run query and the rule board read", () => {
    store().setIsLoading(true);
    expect(store().isLoading).toBe(true);

    store().setIsLoading(false);
    expect(store().isLoading).toBe(false);
  });

  it("clearStates turns loading off and resets the query and its name", () => {
    const queryBuilder = useQueryBuilderStore.getState();
    queryBuilder.setQueryName("My query");
    queryBuilder.setQueryBuilderJson({ id: "root", rules: [createRule()] });
    useStateManagementStore.setState({ isLoading: true });

    store().clearStates();

    expect(store().isLoading).toBe(false);
    expect(useQueryBuilderStore.getState().queryName).toBe("");
    expect(useQueryBuilderStore.getState().queryBuilderJson.rules).toEqual(
      DEFAULT_QUERY.rules,
    );
  });
});
