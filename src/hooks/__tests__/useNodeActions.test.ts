import { renderHook } from "@testing-library/react";
import useFeatures from "@/hooks/useFeatures";
import { createRuleGroup } from "@/utils/rules";
import useNodeActions from "../useNodeActions";

jest.mock("@/hooks/useFeatures");
jest.mock("@/providers/CohortBuilderProvider", () => ({
  useCohortBuilderContext: () => ({ createAndScroll: jest.fn() }),
}));

const mockFeatures = useFeatures as jest.MockedFunction<typeof useFeatures>;

const groupActionLabels = (queryBuilderUseDemographicRule: boolean) => {
  mockFeatures.mockReturnValue({
    queryBuilderUseDemographicRule,
  } as ReturnType<typeof useFeatures>);

  const { result } = renderHook(() => useNodeActions(createRuleGroup()));

  return result.current.actions.map(({ label }) => label);
};

describe("useNodeActions", () => {
  it("hides Add Age Rule on a group when the demographic rule replaces it", () => {
    expect(groupActionLabels(true)).not.toContain("Add Age Rule");
  });

  it("offers Add Age Rule on a group when the demographic rule is off", () => {
    expect(groupActionLabels(false)).toContain("Add Age Rule");
  });
});
