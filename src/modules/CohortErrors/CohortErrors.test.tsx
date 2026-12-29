import "@testing-library/jest-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortErrors from "./CohortErrors";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { useStateManagementStore } from "@/store/stateManagementStore";
import { useFeatureFlagsStore } from "@/store/featureFlagsStore";
import { RuleGroupType } from "@/types/rules";
import { RuleErrors } from "@/utils/rules";
import { DatasetErrors } from "@/utils/datasets";

const knownRule = (id: string) => ({
  id,
  rule: { concept: { concept_id: 1234, name: "Diabetes" } },
});

const emptyRule = (id: string) => ({ id, rule: { concept: null } });

const setQuery = (query: RuleGroupType) =>
  act(() => {
    useQueryBuilderStore.getState().setQueryBuilderJson(query);
  });

describe("CohortErrors", () => {
  beforeEach(() => {
    useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
    useStateManagementStore.setState(
      useStateManagementStore.getInitialState(),
      true,
    );
    useFeatureFlagsStore.setState(useFeatureFlagsStore.getInitialState(), true);
    useQueryBuilderStore.getState().setSelectedDatasets(["dataset-1"]);
  });

  it("shows nothing when the query is valid, so the builder is not cluttered", () => {
    render(<CohortErrors />);

    setQuery({
      id: "root",
      rules: [knownRule("rule-1")],
    } as RuleGroupType);

    expect(useQueryBuilderStore.getState().errors).toEqual([]);
    expect(screen.queryByTestId("ErrorIcon")).not.toBeInTheDocument();
    expect(screen.queryByText(/Error/)).not.toBeInTheDocument();
  });

  it("shows a single error inline so the user sees what to fix without expanding anything", () => {
    render(<CohortErrors />);

    setQuery({
      id: "root",
      rules: [emptyRule("rule-1")],
    } as RuleGroupType);

    expect(screen.getByText(RuleErrors.EMPTY_RULE)).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("tells the user to pick a collection when none is selected", () => {
    render(<CohortErrors />);

    act(() => {
      useQueryBuilderStore.getState().setSelectedDatasets([]);
    });
    setQuery({
      id: "root",
      rules: [knownRule("rule-1")],
    } as RuleGroupType);

    expect(screen.getByText(DatasetErrors.NO_DATASETS)).toBeInTheDocument();
  });

  it("summarises several errors with a plural count the user can expand to read each one", async () => {
    const user = userEvent.setup();
    render(<CohortErrors />);

    act(() => {
      useQueryBuilderStore.getState().setSelectedDatasets([]);
    });
    setQuery({
      id: "root",
      rules: [emptyRule("rule-1")],
    } as RuleGroupType);

    const summary = screen.getByRole("button", { name: "2 Errors" });
    expect(summary).toHaveAttribute("aria-expanded", "false");

    await user.click(summary);

    expect(summary).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(DatasetErrors.NO_DATASETS)).toBeVisible();
    expect(screen.getByText(RuleErrors.EMPTY_RULE)).toBeVisible();
  });

  it("lists query warnings separately from errors so the user can tell what blocks the query", async () => {
    const user = userEvent.setup();
    render(<CohortErrors />);

    setQuery({
      id: "root",
      rules: [emptyRule("rule-1")],
      warnings: ["First warning", "Second warning"],
    } as RuleGroupType);

    expect(screen.getByText(RuleErrors.EMPTY_RULE)).toBeVisible();
    expect(screen.queryByText("First warning")).not.toBeVisible();

    await user.click(screen.getByRole("button", { name: "2 Warnings" }));

    expect(screen.getByText(RuleErrors.EMPTY_RULE)).toBeVisible();
    expect(screen.getByText("First warning")).toBeVisible();
    expect(screen.getByText("Second warning")).toBeVisible();
    expect(
      screen.getByText(
        "Please review the query builder to validate the logic is intended",
      ),
    ).toBeVisible();
  });

  it("hides errors while loading so stale errors from the previous query are not shown", () => {
    render(<CohortErrors />);

    setQuery({
      id: "root",
      rules: [emptyRule("rule-1")],
    } as RuleGroupType);
    expect(screen.getByText(RuleErrors.EMPTY_RULE)).toBeInTheDocument();

    act(() => {
      useStateManagementStore.setState({ isLoading: true });
    });

    expect(screen.queryByText(RuleErrors.EMPTY_RULE)).not.toBeInTheDocument();
  });
});
