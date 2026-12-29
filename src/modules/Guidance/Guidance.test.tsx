import "@testing-library/jest-dom";
import fs from "fs";
import path from "path";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ElementType } from "react";
import Guidance from "./Guidance";
import MockCohortDiscoveryServiceStore from "@/store/MockCohortDiscoveryServiceStore";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { Concept } from "@/types/api";
import {
  AgeFilterType,
  CombinatorType,
  OperatorType,
  RuleGroupType,
  RuleLeafType,
  RuleNodeType,
} from "@/types/rules";
import { findById, isAgeFilter, isOperator, isRuleGroup } from "@/utils/rules";

type MdxProps = {
  components: Record<string, ElementType>;
  [prop: string]: unknown;
};

jest.mock("@/content/guidance/queryBuilder/tool.mdx", () => ({
  __esModule: true,
  default: () => <p>Click a rule to view and refine the options for that rule.</p>,
}));
jest.mock("@/content/guidance/queryBuilder/rule.mdx", () => ({
  __esModule: true,
  default: ({ components: C, showSelectors }: MdxProps) =>
    showSelectors ? (
      <>
        <C.AddTimeFrameButton label="Add timeframe" />
        <C.AddAgeButton label="Add age" />
        <C.AddValueAsNumberButton label="Add value" />
      </>
    ) : null,
}));
jest.mock("@/content/guidance/queryBuilder/group.mdx", () => ({
  __esModule: true,
  default: ({ components: C, nestedGroupsEnabled }: MdxProps) => (
    <>
      <C.AddNewRuleButton label="Add new rule to group" />
      <C.AddNewOperatorButton label="Add new and/or to group" />
      <C.AddNewAgeFilterButton label="Add new age rule to group" />
      {nestedGroupsEnabled ? (
        <C.AddNewGroupButton label="Add new subgroup to group" />
      ) : null}
    </>
  ),
}));
jest.mock("@/content/guidance/queryBuilder/multipleItem.mdx", () => ({
  __esModule: true,
  default: ({ components: C, containsGroup }: MdxProps) => (
    <>
      <C.DeleteMenuItem label="Delete selected" />
      <C.ConvertToGroupMenuItem
        label="Convert to group"
        disabled={containsGroup}
      />
    </>
  ),
}));
jest.mock("@/content/guidance/queryBuilder/operator.mdx", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/content/guidance/queryBuilder/ageFilter.mdx", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/content/guidance/queryBuilder/emptyRule.mdx", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/content/guidance/queryBuilder/exclusionGuidance.mdx", () => ({
  __esModule: true,
  default: () => null,
}));

const asthma = { concept_id: 1, name: "Asthma", category: "Condition" };
const hba1c = { concept_id: 2, name: "HbA1c", category: "Measurement" };
const female = { concept_id: 3, name: "Female", category: "Gender" };

const leaf = (id: string, concept: Concept | Concept[] | null, extra = {}) =>
  ({ id, rule: { concept }, ...extra }) as RuleLeafType;
const and = (id: string): OperatorType => ({
  id,
  combinator: CombinatorType.AND,
});
const group = (id: string, rules: RuleNodeType[]): RuleGroupType => ({
  id,
  rules,
});
const root = (rules: RuleNodeType[]) => group("root", rules);

const renderGuidance = (
  query: RuleGroupType,
  selectedIds: string[],
  flags: Record<string, boolean> = {},
) => {
  render(
    <MockCohortDiscoveryServiceStore
      overrides={{
        queryBuilder: useQueryBuilderStore.getInitialState(),
        featureFlags: { flags },
      }}
    >
      <Guidance />
    </MockCohortDiscoveryServiceStore>,
  );
  act(() => {
    const { setQueryBuilderJson, setSelected } = useQueryBuilderStore.getState();
    setQueryBuilderJson(query);
    setSelected(selectedIds, true, true);
  });
};

const storedQuery = () => useQueryBuilderStore.getState().queryBuilderJson;
const storedNode = <T extends RuleNodeType>(id: string) =>
  findById(storedQuery(), id) as T;

const clickButton = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("Guidance", () => {
  describe("which guidance is shown", () => {
    it("tells the user how to start when nothing is selected", () => {
      renderGuidance(root([leaf("r1", asthma)]), []);

      expect(
        screen.getByText(
          "Click a rule to view and refine the options for that rule.",
        ),
      ).toBeInTheDocument();
    });

    it.each([
      ["a diagnosis rule", [leaf("r1", asthma)], "Diagnosis Rule"],
      [
        "a rule mixing concepts from different domains",
        [leaf("r1", [asthma, hba1c])],
        "Rule",
      ],
      ["a blank rule", [leaf("r1", null)], "Search Categories"],
      ["an and/or operator", [leaf("x", asthma), and("r1")], "Operator"],
      ["a group", [group("r1", [leaf("x", asthma)])], "Group"],
      [
        "an age rule",
        [{ id: "r1", value: [18, 65] } as AgeFilterType],
        "Age Rule",
      ],
    ])(
      "names the panel after what was clicked so the user knows what they are editing (%s)",
      (_kind, rules, title) => {
        renderGuidance(root(rules), ["r1"]);

        expect(screen.getByText(title, { exact: true })).toBeInTheDocument();
      },
    );

    it("switches to bulk actions when several nodes are selected", () => {
      renderGuidance(root([leaf("r1", asthma), and("o1"), leaf("r2", hba1c)]), [
        "r1",
        "r2",
      ]);

      expect(screen.getByText("Bulk Select Actions")).toBeInTheDocument();
    });
  });

  describe("rule parameters", () => {
    it("adds an empty timeframe to the rule and hides the button so it cannot be added twice", async () => {
      renderGuidance(root([leaf("r1", asthma)]), ["r1"]);

      await clickButton("Add timeframe");

      expect(storedNode<RuleLeafType>("r1").timeConstraint).toEqual([
        null,
        null,
      ]);
      expect(
        screen.queryByRole("button", { name: "Add timeframe" }),
      ).not.toBeInTheDocument();
    });

    it("adds an empty age range to the rule and hides the button so it cannot be added twice", async () => {
      renderGuidance(root([leaf("r1", asthma)]), ["r1"]);

      await clickButton("Add age");

      expect(storedNode<RuleLeafType>("r1").ageConstraint).toEqual([
        null,
        null,
      ]);
      expect(
        screen.queryByRole("button", { name: "Add age" }),
      ).not.toBeInTheDocument();
    });

    it("blocks combining timeframe and age on one rule when constrained for Bunny v1, as Bunny v1 can't run that", () => {
      renderGuidance(
        root([
          leaf("r1", asthma, { timeConstraint: ["2020-01-01", null] }),
          and("o1"),
          leaf("r2", hba1c, { ageConstraint: [18, null] }),
        ]),
        ["r1"],
        { "constrain-for-bunny-v1": true },
      );
      expect(screen.getByRole("button", { name: "Add age" })).toBeDisabled();

      act(() => useQueryBuilderStore.getState().setSelected("r2", true, true));
      expect(
        screen.getByRole("button", { name: "Add timeframe" }),
      ).toBeDisabled();
    });

    it("allows combining timeframe and age on one rule when not constrained for Bunny v1", () => {
      renderGuidance(
        root([leaf("r1", asthma, { timeConstraint: ["2020-01-01", null] })]),
        ["r1"],
        { "constrain-for-bunny-v1": false },
      );

      expect(screen.getByRole("button", { name: "Add age" })).toBeEnabled();
    });

    it("adds an empty value filter to a measurement rule when value filters are turned on", async () => {
      renderGuidance(root([leaf("r1", hba1c)]), ["r1"], {
        "query-builder-use-value-as-number": true,
      });

      await clickButton("Add value");

      expect(storedNode<RuleLeafType>("r1").valueAsNumber).toEqual([
        null,
        null,
      ]);
      expect(
        screen.queryByRole("button", { name: "Add value" }),
      ).not.toBeInTheDocument();
    });

    it.each([
      ["a diagnosis rule, which has no numeric value", asthma, true],
      ["a measurement rule while value filters are off", hba1c, false],
    ])(
      "does not offer a value filter for %s",
      (_case, concept, valueFlag) => {
        renderGuidance(root([leaf("r1", concept)]), ["r1"], {
          "query-builder-use-value-as-number": valueFlag,
        });

        expect(
          screen.queryByRole("button", { name: "Add value" }),
        ).not.toBeInTheDocument();
      },
    );

    it("does not offer timeframe or age for a demographic rule, which has no event date", () => {
      renderGuidance(root([leaf("r1", female)]), ["r1"]);

      expect(screen.getByText("Demographic Rule")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Add timeframe" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Add age" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("group actions", () => {
    const existing = [leaf("a", asthma), and("o1"), leaf("b", hba1c)];
    const selectGroup = (flags: Record<string, boolean> = {}) =>
      renderGuidance(root([group("g1", existing)]), ["g1"], flags);
    const groupRules = () => storedNode<RuleGroupType>("g1").rules;
    const existingIds = existing.map((node) => node.id);

    it("adds a blank rule to the top of the group, joined to the existing rules by an operator", async () => {
      selectGroup();

      await clickButton("Add new rule to group");

      const [added, operator, ...rest] = groupRules();
      expect(added).toMatchObject({ rule: { concept: null } });
      expect(isOperator(operator)).toBe(true);
      expect(rest.map((node) => node.id)).toEqual(existingIds);
    });

    it("adds an and/or operator to the top of the group", async () => {
      selectGroup();

      await clickButton("Add new and/or to group");

      const [operator, ...rest] = groupRules();
      expect(isOperator(operator)).toBe(true);
      expect(rest.map((node) => node.id)).toEqual(existingIds);
    });

    it("adds an age rule to the top of the group, joined to the existing rules by an operator", async () => {
      selectGroup();

      await clickButton("Add new age rule to group");

      const [added, operator, ...rest] = groupRules();
      expect(isAgeFilter(added)).toBe(true);
      expect(isOperator(operator)).toBe(true);
      expect(rest.map((node) => node.id)).toEqual(existingIds);
    });

    it("hides the age rule button when demographic rules are on, as age is set through demographics instead", () => {
      selectGroup({ "query-builder-use-demographic-rule": true });

      expect(
        screen.queryByRole("button", { name: "Add new age rule to group" }),
      ).not.toBeInTheDocument();
    });

    it("adds a subgroup to the top of the group when nested groups are allowed", async () => {
      selectGroup({ "query-builder-allow-nested-groups": true });

      await clickButton("Add new subgroup to group");

      const [added, operator, ...rest] = groupRules();
      expect(isRuleGroup(added)).toBe(true);
      expect(isOperator(operator)).toBe(true);
      expect(rest.map((node) => node.id)).toEqual(existingIds);
    });

    it("does not offer subgroups when nested groups are not allowed", () => {
      selectGroup({ "query-builder-allow-nested-groups": false });

      expect(
        screen.queryByRole("button", { name: "Add new subgroup to group" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("bulk actions", () => {
    it("deletes every selected node from the query", async () => {
      renderGuidance(
        root([
          leaf("r1", asthma),
          and("o1"),
          leaf("r2", hba1c),
          and("o2"),
          leaf("r3", female),
        ]),
        ["r1", "r3"],
      );

      await clickButton("Delete selected");

      const remaining = storedQuery().rules.map((node) => node.id);
      expect(remaining).not.toContain("r1");
      expect(remaining).not.toContain("r3");
      expect(remaining).toContain("r2");
    });

    it("enables Convert to group when only top-level rules are selected", () => {
      renderGuidance(root([leaf("r1", asthma), and("o1"), leaf("r2", hba1c)]), [
        "r1",
        "r2",
      ]);

      expect(
        screen.getByRole("button", { name: "Convert to group" }),
      ).toBeEnabled();
    });

    it.each([
      [
        "a group is selected",
        root([group("g1", [leaf("a", asthma)]), and("o1"), leaf("r1", hba1c)]),
        ["g1", "r1"],
      ],
      [
        "a rule inside a group is selected",
        root([
          group("g1", [leaf("a", asthma), and("o2"), leaf("b", female)]),
          and("o1"),
          leaf("r1", hba1c),
        ]),
        ["a", "b"],
      ],
    ])(
      "blocks converting to a group when %s, as nested groups are not supported",
      (_case, query, selectedIds) => {
        renderGuidance(query, selectedIds);

        expect(
          screen.getByRole("button", { name: "Convert to group" }),
        ).toBeDisabled();
      },
    );
  });

  // Jest can't load MDX, so the guidance files are mocked above; this keeps the mocks in line with the real files
  describe("guidance file mocks", () => {
    const guidanceFile = (name: string) =>
      fs
        .readFileSync(
          path.join(process.cwd(), "src/content/guidance/queryBuilder", name),
          "utf8",
        )
        .replace(/\s+/g, " ");

    it.each([
      [
        "tool.mdx",
        ["Click a rule to view and refine the options for that rule."],
      ],
      [
        "rule.mdx",
        [
          '{props.showSelectors && <> <AddTimeFrameButton label="Add timeframe"',
          '<AddAgeButton label="Add age"',
          '<AddValueAsNumberButton label="Add value"',
        ],
      ],
      [
        "group.mdx",
        [
          '<AddNewRuleButton label="Add new rule to group"',
          '<AddNewOperatorButton label="Add new and/or to group"',
          '<AddNewAgeFilterButton label="Add new age rule to group"',
          '{props.nestedGroupsEnabled ? <AddNewGroupButton label="Add new subgroup to group"',
        ],
      ],
      [
        "multipleItem.mdx",
        [
          '<DeleteMenuItem label="Delete selected"',
          '<ConvertToGroupMenuItem label="Convert to group" disabled={props.containsGroup}',
        ],
      ],
    ])(
      "%s still has the text, buttons and conditions its mock copies",
      (file, snippets) => {
        const source = guidanceFile(file);

        snippets.forEach((snippet) => expect(source).toContain(snippet));
      },
    );
  });
});
