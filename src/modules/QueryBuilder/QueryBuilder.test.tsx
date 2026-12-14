import "@testing-library/jest-dom";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QueryBuilder from "./QueryBuilder";

import { getQueryJson } from "./__mocks__/getQueryJson";

import MockCohortDiscoveryServiceStore from "@/store/MockCohortDiscoveryServiceStore";
import { Query } from "@/types/api";
import { DEFAULT_FLAGS } from "@/config/featureFlags";

let mockUrlQueryPid: string | null = null;
jest.mock("@/hooks/useSearchParams", () => ({
  __esModule: true,
  default: () => ({
    searchParams: {
      get: (name: string) => (name === "query" ? mockUrlQueryPid : null),
    },
    getSearchParam: jest.fn(),
    setSearchParam: jest.fn(),
    setSearchParams: jest.fn(),
    clearSearchParams: jest.fn(),
  }),
}));

const setQueryBuilderJson = jest.fn();

describe("QueryBuilder", () => {
  describe("hydration from the server query prop (DP-1057)", () => {
    const editedQuery: Query = {
      id: 1,
      pid: "query-b",
      name: "Query B",
      definition: getQueryJson({
        demographics: { age: null, sex: [], race: [], location: null },
      }),
      created_at: "2024-01-01T00:00:00Z",
      tasks: [],
    };

    const renderWithQuery = () =>
      render(
        <MockCohortDiscoveryServiceStore
          overrides={{
            queryBuilder: {
              queryBuilderJson: getQueryJson(),
              setQueryBuilderJson,
            },
          }}
        >
          <QueryBuilder query={editedQuery} />
        </MockCohortDiscoveryServiceStore>,
      );

    beforeEach(() => {
      setQueryBuilderJson.mockClear();
      mockUrlQueryPid = null;
    });

    it("does not hydrate when the prop pid does not match the URL query pid", () => {
      mockUrlQueryPid = "some-other-query";
      renderWithQuery();

      expect(setQueryBuilderJson).not.toHaveBeenCalledWith(
        editedQuery.definition,
      );
    });

    it("hydrates when the prop pid matches the URL query pid", () => {
      mockUrlQueryPid = "query-b";
      renderWithQuery();

      expect(setQueryBuilderJson).toHaveBeenCalledWith(editedQuery.definition);
    });
  });

  const renderComponent = () => {
    const query = getQueryJson();
    const rendered = render(
      <MockCohortDiscoveryServiceStore
        overrides={{
          queryBuilder: {
            queryBuilderJson: query,
            setQueryBuilderJson,
            selectNodeWithModifiers: jest.fn(),
          },
        }}
      >
        <QueryBuilder />
      </MockCohortDiscoveryServiceStore>,
    );
    return rendered;
  };

  it("renders query in the builder", async () => {
    renderComponent();

    const rules = screen.getAllByTestId("sortable-rule");
    expect(rules).toHaveLength(12);

    const groupHeadings = screen.getAllByRole("heading", { name: /group/i });
    expect(groupHeadings).toHaveLength(1);

    const groupCard = groupHeadings[0].closest(
      '[data-testid="clickable-card"]',
    );
    expect(groupCard).toBeInTheDocument();

    let scope = within(groupCard as HTMLInputElement);
    const groupRules = scope.getAllByTestId("sortable-rule");
    expect(groupRules).toHaveLength(3);

    scope = within(groupRules[0] as HTMLInputElement);
    expect(
      scope.getByText("Moderna - SARS-CoV-2 (COVID-19) vaccine", {
        exact: false,
      }),
    ).toBeInTheDocument();

    scope = within(groupRules[1] as HTMLInputElement);
    expect(scope.getByText("OR")).toBeInTheDocument();

    scope = within(groupRules[2] as HTMLInputElement);
    expect(
      scope.getByText("Pfizer - SARS-CoV-2 (COVID-19) vaccine", {
        exact: false,
      }),
    ).toBeInTheDocument();

    const ruleHeadings = screen.getAllByRole("heading", { name: /rule/i });
    expect(ruleHeadings).toHaveLength(6);

    const expectedTexts = [
      "Oxford, AstraZeneca - SARS-CoV-2 (COVID-19) vaccine AZD1222",
      "Close contact with confirmed COVID-19 case person/patient",
      "SARS-CoV-2 antibody to nucleocapsid (N) protein present",
      "Chronic kidney disease stage 3",
    ];

    ruleHeadings.slice(2).map((heading, i) => {
      const ruleCard = heading.closest('[data-testid="clickable-card"]');
      const scope = within(ruleCard as HTMLElement);
      expect(
        scope.getByText(expectedTexts[i], {
          exact: false,
        }),
      ).toBeInTheDocument();
      return;
    });
  });

  it.each([
    ["clicked", null],
    ["Enter is pressed", "{Enter}"],
    ["Space is pressed", " "],
  ])(
    "deletes the rule when Delete is %s",
    async (_, key) => {
      const user = userEvent.setup();
      renderComponent();
      setQueryBuilderJson.mockClear();

      const TARGET_TEXT = "Chronic kidney disease stage 3";
      const wrapper = screen
        .getByText(TARGET_TEXT, { exact: false })
        .closest('[data-testid="sortable-rule"]') as HTMLElement;

      const ruleId = within(wrapper)
        .getAllByTestId("clickable-card")[0]
        .getAttribute("data-id");
      expect(JSON.stringify(getQueryJson())).toContain(ruleId);

      await user.hover(wrapper);
      const deleteButton = await within(wrapper).findByLabelText("Delete");

      if (key === null) {
        await user.click(deleteButton);
      } else {
        deleteButton.focus();
        await user.keyboard(key);
      }

      expect(setQueryBuilderJson).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(setQueryBuilderJson.mock.calls[0][0])).not.toContain(
        ruleId,
      );
    },
  );

  it("shows a rule's and its group's buttons while focus is inside the rule", async () => {
    const user = userEvent.setup();
    renderComponent();

    const rule = screen
      .getByText("Moderna - SARS-CoV-2 (COVID-19) vaccine", { exact: false })
      .closest('[data-testid="sortable-rule"]') as HTMLElement;
    const group = rule.parentElement?.closest(
      '[data-testid="sortable-rule"]',
    ) as HTMLElement;
    expect(within(rule).queryByLabelText("Delete")).not.toBeInTheDocument();

    while (!rule.contains(document.activeElement)) await user.tab();

    expect(within(rule).getByLabelText("Drag")).toBeInTheDocument();
    expect(within(rule).getByLabelText("Delete")).toBeInTheDocument();
    expect(within(group).getAllByLabelText("Drag")).toHaveLength(2);

    act(() => (document.activeElement as HTMLElement).blur());

    await waitFor(() =>
      expect(within(rule).queryByLabelText("Delete")).not.toBeInTheDocument(),
    );
  });

  it("lets keyboard users reach an AND/OR block and its buttons", async () => {
    renderComponent();

    const operator = screen
      .getByText("OR")
      .closest('[data-testid="clickable-card"]') as HTMLElement;
    expect(operator).toHaveAttribute("tabindex", "0");
    expect(operator).toHaveRole("group");
    expect(operator).toHaveAccessibleName();

    act(() => operator.focus());

    const wrapper = operator.closest(
      '[data-testid="sortable-rule"]',
    ) as HTMLElement;
    expect(within(wrapper).getByLabelText("Drag")).toBeInTheDocument();
    expect(within(wrapper).getByLabelText("Delete")).toBeInTheDocument();
  });

  it("hides a block's buttons when the mouse leaves, even after clicking into it", async () => {
    const user = userEvent.setup();
    renderComponent();

    const operator = screen
      .getByText("OR")
      .closest('[data-testid="clickable-card"]') as HTMLElement;
    const wrapper = operator.closest(
      '[data-testid="sortable-rule"]',
    ) as HTMLElement;

    await user.click(operator);
    expect(wrapper).toContainElement(document.activeElement as HTMLElement);

    await user.unhover(wrapper);

    await waitFor(() =>
      expect(within(wrapper).queryAllByLabelText("Delete")).toHaveLength(0),
    );
  });

  it("moves the selected rule to the bottom after drag-and-drop", async () => {
    const user = userEvent.setup();
    renderComponent();

    const TARGET_TEXT =
      "Oxford, AstraZeneca - SARS-CoV-2 (COVID-19) vaccine AZD1222";

    const allRules = () => screen.getAllByTestId("sortable-rule");
    const indexOfRuleByText = (text: string) =>
      allRules().findIndex((el) =>
        within(el).queryByText(text, { exact: false }),
      );

    const initialIndex = indexOfRuleByText(TARGET_TEXT);
    expect(initialIndex).toBeGreaterThanOrEqual(0);
    const lastIndexBefore = allRules().length - 1;
    expect(initialIndex).not.toBe(lastIndexBefore);

    const startCard = allRules()[initialIndex];

    const wrapper = startCard.closest(
      '[data-testid="sortable-rule"]',
    ) as HTMLElement;
    expect(wrapper).toBeTruthy();

    expect(within(wrapper).queryByLabelText("Drag")).not.toBeInTheDocument();

    await user.hover(wrapper);

    const dragHandleStart = await within(wrapper).findByLabelText("Drag");
    expect(dragHandleStart).toBeVisible();

    await userEvent.pointer([
      { target: dragHandleStart, keys: "[MouseLeft>]" },
    ]);

    const farPastLastY = (lastIndexBefore + 5) * 100;
    await userEvent.pointer([
      { coords: { clientX: 10, clientY: farPastLastY } },
    ]);

    await userEvent.pointer([{ keys: "[/MouseLeft]" }]);

    const lastIndexAfter = allRules().length - 1;
    const finalIndex = indexOfRuleByText(TARGET_TEXT);

    expect(finalIndex).toBe(lastIndexAfter);

    const lastCard = allRules()[lastIndexAfter];
    expect(
      within(lastCard).getByText(TARGET_TEXT, {
        exact: false,
      }),
    ).toBeInTheDocument();
  });
});

describe("QueryBuilder query-builder flag", () => {
  const renderWithFlag = (enabled: boolean) =>
    render(
      <MockCohortDiscoveryServiceStore
        overrides={{
          featureFlags: {
            flags: { ...DEFAULT_FLAGS, "query-builder": enabled },
          },
        }}
      >
        <QueryBuilder />
      </MockCohortDiscoveryServiceStore>,
    );

  it("explains that the builder is switched off when the flag is off", () => {
    renderWithFlag(false);

    expect(
      screen.getByText(/The query builder is switched off/),
    ).toBeInTheDocument();
  });

  it("shows the builder when the flag is on", () => {
    renderWithFlag(true);

    expect(
      screen.queryByText(/The query builder is switched off/),
    ).not.toBeInTheDocument();
  });
});
