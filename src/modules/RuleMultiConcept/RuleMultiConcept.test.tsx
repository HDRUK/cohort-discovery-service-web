import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MockCohortDiscoveryServiceStore from "@/store/MockCohortDiscoveryServiceStore";
import { CloseGuardProvider } from "@/providers/CloseGuardProvider";
import { Concept } from "@/types/api";
import { RuleGroupType, RuleLeafType } from "@/types/rules";
import RuleMultiConcept from "./RuleMultiConcept";

const diabetes = { concept_id: 101, name: "Diabetes" } as Concept;
const asthma = { concept_id: 102, name: "Asthma" } as Concept;
const flu = { concept_id: 103, name: "Flu" } as Concept;

const setQueryBuilderJson = jest.fn();

const renderRule = (concepts: Concept[]) => {
  const rule = { id: "rule-1", rule: { concept: concepts } } as RuleLeafType;
  const query = { id: "root", rules: [rule] } as RuleGroupType;

  render(
    <CloseGuardProvider>
      <MockCohortDiscoveryServiceStore
        overrides={{
          queryBuilder: { queryBuilderJson: query, setQueryBuilderJson },
        }}
      >
        <RuleMultiConcept rule={rule} groupId="root" />
      </MockCohortDiscoveryServiceStore>
    </CloseGuardProvider>,
  );
};

const deleteConcept = (name: string) =>
  userEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));

const savedConcept = () =>
  (setQueryBuilderJson.mock.calls.at(-1)?.[0] as RuleGroupType).rules[0] as
    RuleLeafType;

describe("RuleMultiConcept", () => {
  it("shows every concept in the rule with a button to remove it", () => {
    renderRule([diabetes, asthma, flu]);

    ["Diabetes", "Asthma", "Flu"].forEach((name) => {
      expect(screen.getByTitle(name)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: `Remove ${name}` }),
      ).toBeInTheDocument();
    });
  });

  it("removes a deleted concept and keeps the others in the rule", async () => {
    renderRule([diabetes, asthma, flu]);

    await deleteConcept("Asthma");

    expect(savedConcept().rule.concept).toEqual([diabetes, flu]);
  });

  it("turns back into a single-concept rule when only one concept is left", async () => {
    const diabetesWithAlternatives = {
      ...diabetes,
      alternatives: [flu],
    } as Concept;
    renderRule([diabetesWithAlternatives, asthma]);

    await deleteConcept("Asthma");

    expect(savedConcept().rule.concept).toEqual(diabetes);
  });
});
