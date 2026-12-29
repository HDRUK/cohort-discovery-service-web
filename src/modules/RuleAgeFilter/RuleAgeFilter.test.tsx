import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RuleAgeFilter from "./RuleAgeFilter";
import MockCohortDiscoveryServiceStore from "@/store/MockCohortDiscoveryServiceStore";
import { CloseGuardProvider } from "@/providers/CloseGuardProvider";
import { AgeFilterType, CombinatorType, RuleGroupType } from "@/types/rules";

const setQueryBuilderJson = jest.fn();

const renderComponent = (ageFilter: Partial<AgeFilterType> = {}) => {
  const rule = { id: "age-1", value: [18, 65], ...ageFilter } as AgeFilterType;
  const query = {
    id: "root",
    rules: [
      rule,
      { id: "op-1", combinator: CombinatorType.AND },
      {
        id: "rule-1",
        rule: { concept: { concept_id: 1234, name: "Diabetes" } },
      },
    ],
  } as RuleGroupType;

  render(
    <CloseGuardProvider>
      <MockCohortDiscoveryServiceStore
        overrides={{
          queryBuilder: { queryBuilderJson: query, setQueryBuilderJson },
        }}
      >
        <RuleAgeFilter rule={rule} groupId="root" />
      </MockCohortDiscoveryServiceStore>
    </CloseGuardProvider>,
  );

  return { query };
};

describe("RuleAgeFilter", () => {
  beforeEach(() => {
    setQueryBuilderJson.mockClear();
  });

  it("shows the age range the filter restricts the cohort to", () => {
    renderComponent();

    expect(screen.getByText("Age 18 - 65")).toBeInTheDocument();
    expect(screen.getByText("Age")).toBeInTheDocument();
  });

  it("treats a filter with no range as any age, so an unset filter does not look like it excludes people", () => {
    renderComponent({ value: undefined });

    expect(screen.getByText("Any age")).toBeInTheDocument();
  });

  it("has no include or exclude label, since an age filter cannot be excluded", () => {
    renderComponent();

    expect(screen.queryByText("Include")).not.toBeInTheDocument();
    expect(screen.queryByText("Exclude")).not.toBeInTheDocument();
  });

  it("removes only the age filter from the query when the user deletes it", async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.hover(screen.getByText("Age 18 - 65"));
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    expect(setQueryBuilderJson).toHaveBeenCalledTimes(1);
    const ids = setQueryBuilderJson.mock.calls[0][0].rules.map(
      (node: { id: string }) => node.id,
    );
    expect(ids).not.toContain("age-1");
    expect(ids).toContain("rule-1");
  });
});
