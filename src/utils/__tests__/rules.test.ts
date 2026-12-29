import { Concept } from "@/types/api";
import {
  CombinatorType,
  Demographics,
  OperatorType,
  RuleGroupType,
  RuleLeafType,
  RuleNodeType,
} from "@/types/rules";
import {
  createOperator,
  findRulesWithAlternatives,
  groupToRules,
  hasDemographicsContent,
  isOperator,
  mergeConceptIntoRule,
  normaliseOps,
  removeConceptFromSource,
  ruleToGroup,
  RuleErrors,
  validateRuleTree,
  withDefaultAgeWhenEmpty,
} from "@/utils/rules";

const makeLeaf = (id: string, hasAlts = false): RuleLeafType =>
  ({
    id,
    rule: {
      concept: hasAlts
        ? {
            concept_id: 1,
            name: "COVID-19",
            alternatives: [{ concept_id: 2, name: "Acute COVID-19" }],
          }
        : { concept_id: 1, name: "Diabetes" },
    },
  }) as RuleLeafType;

const makeGroup = (id: string, rules: RuleNodeType[]): RuleGroupType =>
  ({ id, rules }) as RuleGroupType;

describe("findRulesWithAlternatives", () => {
  it("returns empty array when no rules have alternatives", () => {
    const rules: RuleNodeType[] = [makeLeaf("a"), makeLeaf("b")];
    expect(findRulesWithAlternatives(rules)).toEqual([]);
  });

  it("returns the ID of a flat rule with alternatives", () => {
    const rules: RuleNodeType[] = [makeLeaf("a", true), makeLeaf("b")];
    expect(findRulesWithAlternatives(rules)).toEqual(["a"]);
  });

  it("collects multiple alternative rule IDs from a flat list", () => {
    const rules: RuleNodeType[] = [
      makeLeaf("a", true),
      makeLeaf("b"),
      makeLeaf("c", true),
    ];
    expect(findRulesWithAlternatives(rules)).toEqual(["a", "c"]);
  });

  it("recurses into nested groups to find alternative rules", () => {
    const inner = makeGroup("group-inner", [makeLeaf("nested", true)]);
    const rules: RuleNodeType[] = [makeLeaf("top"), inner];
    expect(findRulesWithAlternatives(rules)).toEqual(["nested"]);
  });

  it("collects from both top-level and nested locations", () => {
    const inner = makeGroup("group-inner", [makeLeaf("nested", true)]);
    const rules: RuleNodeType[] = [makeLeaf("top", true), inner];
    expect(findRulesWithAlternatives(rules)).toEqual(["top", "nested"]);
  });
});

const EMPTY_BLOCK: Demographics = {
  age: null,
  sex: [],
  race: [],
  location: null,
  death: null,
};

const FEMALE = { concept_id: 8532, name: "Female" } as Concept;

const makeDemographics = (
  overrides: Partial<Demographics> = {},
): Demographics => ({ ...EMPTY_BLOCK, ...overrides });

const PARTIAL_BLOCK = { age: null, race: [] } as unknown as Demographics;

const demographicsOnlyQuery = (demographics?: Demographics): RuleGroupType =>
  ({ id: "root", rules: [], demographics }) as RuleGroupType;

const DEMOGRAPHICS_ONLY_OPTIONS = {
  constrainForBunnyV1: false,
  allowNestedGroups: false,
  allowDemographicsOnly: true,
};

describe("hasDemographicsContent", () => {
  it("reads a block with keys missing rather than throwing", () => {
    expect(() => hasDemographicsContent(PARTIAL_BLOCK)).not.toThrow();
    expect(hasDemographicsContent(PARTIAL_BLOCK)).toBe(false);
  });
});

describe("withDefaultAgeWhenEmpty", () => {
  it("falls back to the full age range when nothing is set", () => {
    expect(withDefaultAgeWhenEmpty(EMPTY_BLOCK).age).toEqual([0, 120]);
  });

  it("leaves a null age alone when another field is set", () => {
    const block = makeDemographics({ sex: [FEMALE] });
    expect(withDefaultAgeWhenEmpty(block)).toBe(block);
  });
});

describe("validateRuleTree — demographics-only queries", () => {
  it("rejects an empty demographics block and says why", () => {
    const result = validateRuleTree(
      demographicsOnlyQuery(EMPTY_BLOCK),
      DEMOGRAPHICS_ONLY_OPTIONS,
    );

    expect(result.valid).toBe(false);
    expect(result.invalidReason).toEqual([
      RuleErrors.DEMOGRAPHICS_BLOCK_IS_EMPTY,
    ]);
  });

  it("stays silent on a blank query with no demographics block", () => {
    const result = validateRuleTree(
      demographicsOnlyQuery(),
      DEMOGRAPHICS_ONLY_OPTIONS,
    );

    expect(result.valid).toBe(false);
    expect(result.invalidReason).toBeUndefined();
  });

  it("accepts a null age when another demographic is set", () => {
    const result = validateRuleTree(
      demographicsOnlyQuery(makeDemographics({ sex: [FEMALE] })),
      DEMOGRAPHICS_ONLY_OPTIONS,
    );

    expect(result.valid).toBe(true);
    expect(result.invalidReason).toBeUndefined();
  });
});

describe("validateRuleTree — rule structure", () => {
  const and = (id = "and") => ({ ...createOperator(), id });
  const or = (id = "or") => ({ ...createOperator(CombinatorType.OR), id });
  const reasons = (rules: RuleNodeType[], options?: BunnyOptions) =>
    validateRuleTree(makeGroup("root", rules), options).invalidReason;

  type BunnyOptions = Parameters<typeof validateRuleTree>[1];

  it("accepts rules joined by operators", () => {
    const result = validateRuleTree(
      makeGroup("root", [makeLeaf("a"), and(), makeLeaf("b")]),
    );

    expect(result.valid).toBe(true);
    expect(result.invalidReason).toBeUndefined();
  });

  it.each([
    [
      "mixes AND and OR in one group",
      [makeLeaf("a"), and(), makeLeaf("b"), or(), makeLeaf("c")],
      RuleErrors.GROUP_OPERATORS_ARE_THE_SAME,
    ],
    [
      "starts with an operator",
      [and(), makeLeaf("a")],
      RuleErrors.GROUP_CANNOT_START_WITH_AN_OPERATOR,
    ],
    [
      "ends with an operator",
      [makeLeaf("a"), and()],
      RuleErrors.GROUP_CANNOT_END_WITH_AN_OPERATOR,
    ],
    [
      "has two rules with no operator between them",
      [makeLeaf("a"), makeLeaf("b")],
      RuleErrors.RULE_NEEDS_OPERATOR,
    ],
    [
      "has two operators next to each other",
      [makeLeaf("a"), and("and-1"), and("and-2"), makeLeaf("b")],
      RuleErrors.OPERATOR_NEEDS_RULE,
    ],
  ])("rejects a query that %s", (_case, rules, error) => {
    expect(reasons(rules)).toContain(error);
  });

  it("rejects an empty rule and a term the parser could not match", () => {
    const empty = { id: "empty", rule: { concept: null } } as RuleLeafType;
    const unknown = {
      id: "unknown",
      rule: { concept: { concept_id: null, name: "Flu" } },
    } as unknown as RuleLeafType;

    expect(reasons([empty, and(), unknown])).toEqual(
      expect.arrayContaining([
        RuleErrors.EMPTY_RULE,
        `${RuleErrors.UNKNOWN_RULE} Flu`,
      ]),
    );
  });

  it("blocks the query until the user picks between a term's alternatives", () => {
    expect(reasons([makeLeaf("a", true)])).toContain(
      RuleErrors.HAS_ALTERNATIVES,
    );
  });

  describe("groups inside groups", () => {
    const nested = () => [
      makeLeaf("a"),
      and("and-1"),
      makeGroup("outer", [
        makeLeaf("b"),
        and("and-2"),
        makeGroup("inner", [makeLeaf("c"), and("and-3"), makeLeaf("d")]),
      ]),
    ];

    it("are rejected while the nested groups flag is off", () => {
      const result = validateRuleTree(makeGroup("root", nested()));
      const outer = result.rules[2] as RuleGroupType;

      expect(result.valid).toBe(false);
      expect(outer.rules[2].invalidReason).toEqual([
        RuleErrors.NO_NESTED_GROUPS,
      ]);
    });

    it("are allowed when the nested groups flag is on", () => {
      const result = validateRuleTree(makeGroup("root", nested()), {
        constrainForBunnyV1: false,
        allowNestedGroups: true,
      });

      expect(result.valid).toBe(true);
    });
  });

  describe("time and age constraints (Bunny v1 can only filter in one direction)", () => {
    const bunnyV1 = { constrainForBunnyV1: true, allowNestedGroups: false };
    const constrained = (constraints: Partial<RuleLeafType>) => [
      { ...makeLeaf("a"), ...constraints },
    ];

    it("rejects a time range with both a start and an end", () => {
      const rules = constrained({
        timeConstraint: ["2020-01-01", "2021-01-01"],
      });

      expect(reasons(rules, bunnyV1)).toContain(
        RuleErrors.TIME_CONSTRAINT_IS_UNIDIRECTIONAL,
      );
      expect(reasons(rules)).toBeUndefined();
    });

    it("rejects a rule constrained by both age and time", () => {
      const rules = constrained({
        timeConstraint: ["2020-01-01", null],
        ageConstraint: [18, null],
      });

      expect(reasons(rules, bunnyV1)).toContain(
        RuleErrors.CANNOT_CONSTRAIN_AGE_AND_TIME,
      );
    });
  });
});

describe("ruleToGroup / groupToRules", () => {
  const combinators = (rules: RuleNodeType[]) =>
    rules.filter(isOperator).map((op) => (op as OperatorType).combinator);

  it("ruleToGroup wraps a rule in a group with a new blank rule above it", () => {
    const group = ruleToGroup(makeLeaf("a"), {
      groupCombinator: CombinatorType.OR,
    });

    const [blank, operator, original] = group.rules;
    expect((blank as RuleLeafType).rule.concept).toBeNull();
    expect(operator).toMatchObject({ combinator: CombinatorType.OR });
    expect(original.id).toBe("a");
  });

  it("groupToRules returns the rules of an included group unchanged", () => {
    const rules = groupToRules(
      makeGroup("g", [
        { ...makeLeaf("a"), exclude: false },
        createOperator(),
        { ...makeLeaf("b"), exclude: false },
      ]),
    );

    expect(rules.filter((r) => !isOperator(r)).map((r) => r.exclude)).toEqual(
      [false, false],
    );
    expect(combinators(rules)).toEqual([CombinatorType.AND]);
  });

  it("groupToRules keeps the meaning of an excluded group: NOT (A AND B) becomes NOT A OR NOT B", () => {
    const excluded = {
      ...makeGroup("g", [
        { ...makeLeaf("a"), exclude: false },
        createOperator(CombinatorType.AND),
        { ...makeLeaf("b"), exclude: false },
      ]),
      exclude: true,
    };

    const rules = groupToRules(excluded);

    expect(rules.filter((r) => !isOperator(r)).map((r) => r.exclude)).toEqual(
      [true, true],
    );
    expect(combinators(rules)).toEqual([CombinatorType.OR]);
  });
});

describe("dragging a concept between rules", () => {
  const diabetes = { concept_id: 1, name: "Diabetes" } as Concept;
  const asthma = { concept_id: 2, name: "Asthma" } as Concept;
  const flu = { concept_id: 3, name: "Flu" } as Concept;
  const leafWith = (concept: RuleLeafType["rule"]["concept"]) =>
    ({ id: "r", rule: { concept } }) as RuleLeafType;
  const conceptOf = (node: RuleNodeType) => (node as RuleLeafType).rule.concept;

  it("mergeConceptIntoRule turns a single-concept rule into a multi-concept rule", () => {
    expect(conceptOf(mergeConceptIntoRule(asthma)(leafWith(diabetes)))).toEqual(
      [diabetes, asthma],
    );
  });

  it("mergeConceptIntoRule fills a blank rule with just the dropped concept", () => {
    expect(conceptOf(mergeConceptIntoRule(asthma)(leafWith(null)))).toEqual(
      asthma,
    );
  });

  it("removeConceptFromSource collapses a rule back to a single concept when one is left", () => {
    const withAlternatives = {
      ...diabetes,
      alternatives: [flu],
    } as Concept;

    const result = removeConceptFromSource(asthma)(
      leafWith([withAlternatives, asthma]),
    );

    expect(conceptOf(result)).toEqual(diabetes);
  });

  it("removeConceptFromSource keeps a multi-concept rule when more than one is left", () => {
    const result = removeConceptFromSource(asthma)(
      leafWith([diabetes, asthma, flu]),
    );

    expect(conceptOf(result)).toEqual([diabetes, flu]);
  });

  it("normaliseOps re-inserts missing operators using the group's existing combinator", () => {
    const group = makeGroup("g", [
      makeLeaf("a"),
      createOperator(CombinatorType.AND),
      makeLeaf("b"),
      makeLeaf("c"),
    ]);

    const result = normaliseOps(group) as RuleGroupType;

    expect(result.rules.map((r) => (isOperator(r) ? r.combinator : r.id)))
      .toEqual(["a", CombinatorType.AND, "b", CombinatorType.AND, "c"]);
  });
});
