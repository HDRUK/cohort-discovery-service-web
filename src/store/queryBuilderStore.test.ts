import { routes } from "@/config/routes";
import { routePost } from "@/lib/routeFetch";
import { useQueryBuilderStore } from "@/store/queryBuilderStore";
import { getMockCollections } from "@/test/fixtures/collections";
import { CombinatorType, RuleGroupType, RuleLeafType } from "@/types/rules";
import { DatasetErrors } from "@/utils/datasets";
import {
  createOperator,
  createRule,
  createRuleGroup,
  findById,
  isOperator,
  isRuleGroup,
  isRuleLeaf,
  RuleErrors,
} from "@/utils/rules";

jest.mock("@/lib/routeFetch", () => ({ routePost: jest.fn() }));

const mockRoutePost = routePost as jest.MockedFunction<typeof routePost>;

const store = () => useQueryBuilderStore.getState();
const selectedIds = () =>
  Object.entries(store().selected)
    .filter(([, isSelected]) => isSelected)
    .map(([id]) => id);

const conceptRule = (concept_id: number, name: string): RuleLeafType =>
  createRule({ concept: { concept_id, name } } as RuleLeafType["rule"]);

const query = (rules: RuleGroupType["rules"]): RuleGroupType => ({
  id: "root",
  rules,
});

beforeEach(() => {
  useQueryBuilderStore.setState(useQueryBuilderStore.getInitialState(), true);
});

describe("queryBuilderStore", () => {
  describe("setQueryBuilderJson", () => {
    it("drops selections for nodes that are no longer in the query, so actions never target a deleted node", () => {
      const kept = conceptRule(1, "Diabetes");
      const removed = conceptRule(2, "Asthma");
      store().setQueryBuilderJson(query([kept, createOperator(), removed]));
      store().select([kept.id, removed.id]);

      store().setQueryBuilderJson(query([kept]));

      expect(selectedIds()).toEqual([kept.id]);
    });

    it("validates the query and reports its errors", () => {
      store().setSelectedDatasets(["dataset-1"]);

      store().setQueryBuilderJson(query([createRule()]));

      expect(store().queryBuilderJson.valid).toBe(false);
      expect(store().errors).toEqual([RuleErrors.EMPTY_RULE]);
    });
  });

  describe("resetQueryBuilderJson", () => {
    beforeEach(() => {
      const rule = conceptRule(1, "Diabetes");
      store().setQueryBuilderJson(query([rule]));
      store().select(rule.id);
      store().setQueryName("My query");
    });

    it("empties the board and the selection but keeps the query name", () => {
      store().resetQueryBuilderJson();

      expect(store().queryBuilderJson.rules).toEqual([]);
      expect(store().selected).toEqual({});
      expect(store().queryName).toBe("My query");
    });

    it("also clears the query name when asked to", () => {
      store().resetQueryBuilderJson(true);

      expect(store().queryName).toBe("");
    });
  });

  describe("selectNodeWithModifiers", () => {
    const [a, b, c] = [
      conceptRule(1, "A"),
      conceptRule(2, "B"),
      conceptRule(3, "C"),
    ];

    it("a plain click selects only the clicked node", () => {
      store().select([a.id, b.id]);

      store().selectNodeWithModifiers(c);

      expect(selectedIds()).toEqual([c.id]);
    });

    it("a plain click on the only selected node deselects it", () => {
      store().select(a.id);

      store().selectNodeWithModifiers(a);

      expect(selectedIds()).toEqual([]);
    });

    it("shift-click adds to the selection and shift-clicking again removes just that node", () => {
      store().select(a.id);

      store().selectNodeWithModifiers(b, { shiftKey: true });
      expect(selectedIds()).toEqual([a.id, b.id]);

      store().selectNodeWithModifiers(a, { shiftKey: true });
      expect(selectedIds()).toEqual([b.id]);
    });

    it("cmd-click on a group selects the group and everything in it", () => {
      const group = createRuleGroup([a, b]);

      store().selectNodeWithModifiers(group, { metaKey: true });

      expect(selectedIds().sort()).toEqual(
        [group.id, ...group.rules.map((r) => r.id)].sort(),
      );
    });
  });

  describe("createNewNode", () => {
    it("adds a rule to an empty board and selects it", () => {
      const created = store().createNewRule();

      expect(store().queryBuilderJson.rules.map((r) => r.id)).toEqual([
        created.id,
      ]);
      expect(selectedIds()).toEqual([created.id]);
    });

    it("puts a new rule at the top with an operator after it, so the query stays well formed", () => {
      const existing = conceptRule(1, "Diabetes");
      store().setQueryBuilderJson(query([existing]));
      store().select(existing.id);

      const created = store().createNewRule();

      const [first, second, third] = store().queryBuilderJson.rules;
      expect(first.id).toBe(created.id);
      expect(isOperator(second)).toBe(true);
      expect(third.id).toBe(existing.id);
      expect(selectedIds()).toEqual([created.id]);
    });

    it("adds a group the same way", () => {
      store().setQueryBuilderJson(query([conceptRule(1, "Diabetes")]));

      const created = store().createNewGroup();

      const [first, second] = store().queryBuilderJson.rules;
      expect(isRuleGroup(first)).toBe(true);
      expect(first.id).toBe(created.id);
      expect(isOperator(second)).toBe(true);
    });
  });

  describe("selected datasets", () => {
    it("reports an error while no dataset is selected and clears it once one is", () => {
      store().setSelectedDatasets([]);
      expect(store().errors).toContain(DatasetErrors.NO_DATASETS);

      store().setSelectedDatasets(["dataset-1"]);
      expect(store().errors).not.toContain(DatasetErrors.NO_DATASETS);
    });

    it("selects every non-synthetic dataset when nothing was selected before", () => {
      const [real, synthetic] = getMockCollections(2, [1]);

      store().initialiseSelectedDatasets([real, synthetic], false);

      expect(store().selectedDatasets).toEqual([real.pid]);
    });

    it("keeps an earlier selection but drops datasets the user can no longer use", () => {
      const [kept, noLongerAvailable, other] = getMockCollections(3);
      store().setSelectedDatasets([kept.pid, noLongerAvailable.pid]);

      store().initialiseSelectedDatasets([kept, other], false);

      expect(store().selectedDatasets).toEqual([kept.pid]);
    });

    it("resetSelectedDatasetsFor clears the remembered selection for a new owner", () => {
      store().setSelectedDatasets(["dataset-1"]);

      store().resetSelectedDatasetsFor(42);

      expect(store().selectedDatasets).toEqual([]);
      expect(store().ownerId).toBe(42);
    });
  });

  describe("getQueryFromText", () => {
    const parsedRule = conceptRule(1, "Diabetes");

    const respondWith = (parsed: RuleGroupType) =>
      mockRoutePost.mockResolvedValue({ data: JSON.stringify(parsed) });

    it("sends the search text and dataset options to the parse-query route", async () => {
      respondWith(query([parsedRule]));

      await store().getQueryFromText("people with diabetes", {
        ignoreSynthetic: true,
        collections: ["dataset-1"],
      });

      expect(mockRoutePost).toHaveBeenCalledWith(routes.api.parseQuery, {
        query: "people with diabetes",
        ignore_synthetic: true,
        collections: ["dataset-1"],
      });
    });

    it("unwraps a single top-level group so its rules land directly on the board", async () => {
      const other = conceptRule(2, "Asthma");
      respondWith(query([createRuleGroup([parsedRule, other])]));

      const result = await store().getQueryFromText("diabetes or asthma");

      expect(result.rules.filter(isRuleLeaf).map((r) => r.id)).toEqual([
        parsedRule.id,
        other.id,
      ]);
    });

    it("only previews the parsed query unless asked to commit it", async () => {
      respondWith(query([parsedRule]));

      await store().getQueryFromText("diabetes");
      expect(findById(store().queryBuilderJson, parsedRule.id)).toBeFalsy();

      await store().getQueryFromText("diabetes", { commit: true });
      expect(findById(store().queryBuilderJson, parsedRule.id)).toBeTruthy();
    });
  });

  describe("node names", () => {
    it("describes unnamed nodes by kind, including when they are excluded", () => {
      expect(store().getNodeName(createRuleGroup([], true))).toBe(
        "Excluded Group",
      );
      expect(store().getNodeName(createOperator(CombinatorType.OR))).toBe(
        "OR operator",
      );
      expect(store().getNodeName(createRule())).toBe("Blank rule");
    });

    it("uses a name the user set on the node", () => {
      const rule = conceptRule(1, "Diabetes");
      store().setQueryBuilderJson(query([rule]));

      store().setNodeName(rule, "Diabetics");

      const renamed = findById(store().queryBuilderJson, rule.id);
      expect(renamed && store().getNodeName(renamed)).toBe("Diabetics");
    });
  });
});
