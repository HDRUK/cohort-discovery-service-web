import { act, renderHook } from "@testing-library/react";
import useFeatures from "@/hooks/useFeatures";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { CombinatorType, RuleGroupType, RuleNodeType } from "@/types/rules";
import {
  createOperator,
  createRule,
  createRuleGroup,
  findById,
  isAgeFilter,
  isOperator,
  isRuleGroup,
} from "@/utils/rules";
import useNodeActions from "../useNodeActions";

jest.mock("@/hooks/useFeatures");
jest.mock("@/providers/CohortBuilderProvider", () => ({
  useCohortBuilderContext: () => ({
    createAndScroll: (create: () => RuleNodeType) => create(),
  }),
}));

const mockFeatures = useFeatures as jest.MockedFunction<typeof useFeatures>;

const leaf = (id: string, exclude = false) => ({
  ...createRule(undefined, exclude),
  id,
});
const and = (id: string) => ({ ...createOperator(CombinatorType.AND), id });
const or = (id: string) => ({ ...createOperator(CombinatorType.OR), id });

type Shape = string | { exclude: boolean; rules: Shape[] };

const shape = (node: RuleNodeType): Shape => {
  if (isOperator(node)) return node.combinator.toUpperCase();
  if (isAgeFilter(node)) return "age";
  if (isRuleGroup(node)) {
    return { exclude: !!node.exclude, rules: node.rules.map(shape) };
  }
  return node.exclude ? `NOT ${node.id}` : node.id;
};

const query = () => useQueryBuilderStore.getState().queryBuilderJson;
const queryShape = () => (shape(query()) as { rules: Shape[] }).rules;
const withoutOperators = (shapes: Shape[]) =>
  shapes.filter((s) => s !== "AND" && s !== "OR");

const setUp = (
  rules: RuleNodeType[],
  nodeId: string,
  selected: string[] = [],
) => {
  const store = useQueryBuilderStore.getState();
  store.setQueryBuilderJson({ id: "root", rules });
  store.setSelected(selected);

  const node = findById(query(), nodeId);
  const { result } = renderHook(() => useNodeActions(node));

  return (label: string) => {
    const action = result.current.actions.find((a) => a.label === label);
    if (!action) throw new Error(`"${label}" is not offered for ${nodeId}`);
    act(() => action.action());
  };
};

const groupActionLabels = (queryBuilderUseDemographicRule: boolean) => {
  mockFeatures.mockReturnValue({
    queryBuilderUseDemographicRule,
  } as ReturnType<typeof useFeatures>);

  const { result } = renderHook(() => useNodeActions(createRuleGroup()));

  return result.current.actions.map(({ label }) => label);
};

beforeEach(() => {
  useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
  mockFeatures.mockReturnValue({
    queryBuilderUseDemographicRule: false,
  } as ReturnType<typeof useFeatures>);
});

describe("useNodeActions", () => {
  it("hides Add Age Rule on a group when the demographic rule replaces it", () => {
    expect(groupActionLabels(true)).not.toContain("Add Age Rule");
  });

  it("offers Add Age Rule on a group when the demographic rule is off", () => {
    expect(groupActionLabels(false)).toContain("Add Age Rule");
  });

  describe("Delete", () => {
    it("removes only the right-clicked node when it is not part of the selection", () => {
      const run = setUp(
        [leaf("a"), and("op1"), leaf("b"), and("op2"), leaf("c")],
        "c",
        ["a", "b"],
      );

      run("Delete");

      expect(withoutOperators(queryShape())).toEqual(["a", "b"]);
      expect(useQueryBuilderStore.getState().selected).toEqual({
        a: true,
        b: true,
      });
    });

    it("removes every selected node when the right-clicked node is part of a multi-selection", () => {
      const run = setUp(
        [leaf("a"), and("op1"), leaf("b"), and("op2"), leaf("c")],
        "a",
        ["a", "op1"],
      );

      run("Delete");

      expect(queryShape()).toEqual(["b", "AND", "c"]);
      expect(useQueryBuilderStore.getState().selected).toEqual({});
    });

    it("removes a node nested inside a group", () => {
      const group = {
        ...createRuleGroup([leaf("a"), and("op1"), leaf("b")]),
        id: "g",
      };
      const run = setUp([group], "b");

      run("Delete");

      const [remainingGroup] = queryShape() as { rules: Shape[] }[];
      expect(withoutOperators(remainingGroup.rules)).toEqual(["a"]);
    });
  });

  describe("Convert to Group", () => {
    it("wraps a single rule in a group with a new blank rule, so the user can add an alternative to it", () => {
      const run = setUp([leaf("a"), and("op1"), leaf("b")], "b");

      run("Convert to Group");

      const group = query().rules[2] as RuleGroupType;
      expect(queryShape()).toEqual([
        "a",
        "AND",
        { exclude: false, rules: [group.rules[0].id, "AND", "b"] },
      ]);
      expect(group.rules[0]).toMatchObject({ rule: { concept: null } });
    });

    it("groups the selected nodes in place when converting one of them, keeping the rest of the query in order", () => {
      const run = setUp(
        [leaf("a"), or("op1"), leaf("b"), and("op2"), leaf("c")],
        "b",
        ["a", "op1", "b"],
      );

      run("Convert to Group");

      expect(queryShape()).toEqual([
        { exclude: false, rules: ["a", "OR", "b"] },
        "AND",
        "c",
      ]);
    });

    it("adds a blank rule and a joining operator when the selection ends on an operator, so the new group is never left dangling", () => {
      const run = setUp([leaf("a"), or("op1"), leaf("b")], "a", ["a", "op1"]);

      run("Convert to Group");

      const group = query().rules[0] as RuleGroupType;
      expect(queryShape()).toEqual([
        { exclude: false, rules: ["a", "OR", expect.any(String)] },
        "AND",
        "b",
      ]);
      expect(group.rules[2]).toMatchObject({ rule: { concept: null } });
    });

    it("is offered on an operator once several nodes are selected, so a selection can be grouped from any of its nodes", () => {
      const run = setUp([leaf("a"), or("op1"), leaf("b")], "op1", [
        "a",
        "op1",
        "b",
      ]);

      run("Convert to Group");

      expect(queryShape()).toEqual([
        { exclude: false, rules: ["a", "OR", "b"] },
      ]);
    });
  });

  describe("Change Operator", () => {
    it("switches AND to OR", () => {
      const run = setUp([leaf("a"), and("op1"), leaf("b")], "op1");

      run("Change Operator");

      expect(queryShape()).toEqual(["a", "OR", "b"]);
    });

    it("switches OR back to AND", () => {
      const run = setUp([leaf("a"), or("op1"), leaf("b")], "op1");

      run("Change Operator");

      expect(queryShape()).toEqual(["a", "AND", "b"]);
    });
  });

  describe("Ungroup", () => {
    it("moves a group's nodes up into its parent in the same place", () => {
      const group = {
        ...createRuleGroup([leaf("b"), or("op2"), leaf("c")]),
        id: "g",
      };
      const run = setUp([leaf("a"), and("op1"), group], "g");

      run("Ungroup");

      expect(queryShape()).toEqual(["a", "AND", "b", "OR", "c"]);
    });

    it("flips each rule's exclude and each operator when ungrouping an excluded group, so the query still finds the same people", () => {
      const group = {
        ...createRuleGroup([leaf("b"), and("op2"), leaf("c", true)], true),
        id: "g",
      };
      const run = setUp([leaf("a"), and("op1"), group], "g");

      run("Ungroup");

      expect(queryShape()).toEqual(["a", "AND", "NOT b", "OR", "c"]);
    });
  });

  describe("adding to a group", () => {
    const groupQuery = () => [
      { ...createRuleGroup([leaf("a"), and("op1"), leaf("b")]), id: "g" },
    ];

    it("Add Rule puts a blank rule and an operator at the top of the group", () => {
      const run = setUp(groupQuery(), "g");

      run("Add Rule");

      const group = query().rules[0] as RuleGroupType;
      expect(queryShape()).toEqual([
        { exclude: false, rules: [group.rules[0].id, "AND", "a", "AND", "b"] },
      ]);
      expect(group.rules[0]).toMatchObject({ rule: { concept: null } });
    });

    it("Add And/Or puts only an operator at the top of the group", () => {
      const run = setUp(groupQuery(), "g");

      run("Add And/Or");

      expect(queryShape()).toEqual([
        { exclude: false, rules: ["AND", "a", "AND", "b"] },
      ]);
    });

    it("Add Age Rule puts an age rule and an operator at the top of the group", () => {
      const run = setUp(groupQuery(), "g");

      run("Add Age Rule");

      expect(queryShape()).toEqual([
        { exclude: false, rules: ["age", "AND", "a", "AND", "b"] },
      ]);
    });
  });
});
