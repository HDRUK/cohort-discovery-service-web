import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import QueriesTable from "./QueriesTable";
import { getMockQuery } from "@/test/fixtures/queries";
import { paginateData } from "@/utils/mock";
import MockCohortDiscoveryServiceStore from "@/store/MockCohortDiscoveryServiceStore";

// MockCohortDiscoveryServiceStore shares one QueryClient across tests, so a
// table rendered with data would leave it cached and a later "no data" render
// would show those rows instead of the skeleton. Give each render its own.
const inFreshStore = (props: { initialData?: Parameters<typeof paginateData>[0] }) => (
  <MockCohortDiscoveryServiceStore>
    <QueryClientProvider client={new QueryClient()}>
      <QueriesTable
        initialData={props.initialData && paginateData(props.initialData)}
      />
    </QueryClientProvider>
  </MockCohortDiscoveryServiceStore>
);

const renderQueriesTable = (ui: ReactElement) => render(ui).container;

describe("QueriesTable", () => {
  /* it("renders a query row with task stats", async () => {
    const data = [
      getMockQuery({ id: 1, pid: "abcde", tasks: [getMockTask()] }),
      getMockQuery({ id: 2, pid: "fghij", tasks: [] }),
      getMockQuery({
        id: 1,
        pid: "klmno",
        tasks: [getMockTask(), getMockTask({ completed_at: null })],
      }),
    ];
    render(
      <QueriesTable queries={paginateData({ data })} hasIncomplete={false} />
    );

    expect(screen.getByText("abcde")).toBeInTheDocument();
    expect(screen.getByText("fghij")).toBeInTheDocument();
    expect(screen.getByText("klmno")).toBeInTheDocument();

    const percentCompleteCells = screen.getAllByTestId("percent-complete");

    expect(percentCompleteCells[0]).toHaveTextContent("100%");
    expect(percentCompleteCells[1]).toHaveTextContent("0%");
    expect(percentCompleteCells[2]).toHaveTextContent("50%");
  });*/

  it("expands detail panel and shows natural language + TaskResults", async () => {
    const mockQueries = [getMockQuery()];
    render(
      <MockCohortDiscoveryServiceStore>
        <QueriesTable initialData={paginateData({ data: mockQueries })} />
      </MockCohortDiscoveryServiceStore>,
    );

    const row = screen.getByText("Test Query").closest("tr");
    if (row) {
      fireEvent.click(row);
    }

    expect(screen.getByText("Test Dataset #1")).toBeInTheDocument();
  });

  // The history page shows <QueriesTable /> (skeleton rows) while it streams,
  // then swaps in the loaded table. The browser sizes columns partly from
  // their content, so a fixed-width placeholder bar (MRT's default) makes the
  // columns jump sideways at that swap. Bars sized relative to their column
  // fill the width the column already has instead.
  describe("column widths", () => {
    it("sizes text placeholder bars relative to their column, so they can't change its width", () => {
      const container = renderQueriesTable(inFreshStore({}));
      // per row: [0] MRT's hidden select column, [1] the checkbox column
      const textBars = Array.from(container.querySelectorAll("tbody tr")).flatMap(
        (tr) =>
          Array.from(tr.querySelectorAll<HTMLElement>("td .MuiSkeleton-root")).slice(2),
      );

      expect(textBars.length).toBeGreaterThan(0);
      textBars.forEach((bar) => expect(bar.style.width).toMatch(/%$/));
    });
  });

  // MRT starts each skeleton bar at 100px (what the server sends), then
  // picks a random width in an effect after hydration, so the placeholders
  // visibly change size before the real rows arrive. The bars must keep the
  // width the server sent.
  describe("skeleton placeholders", () => {
    const skeletonWidths = (root: ParentNode) =>
      Array.from(root.querySelectorAll<HTMLElement>("tbody .MuiSkeleton-root")).map(
        (el) => el.style.width,
      );

    // read from the raw HTML: emotion's inline <style> tags inside the table
    // markup get moved by the HTML parser if the string is put into the DOM
    const serverSkeletonWidths = (html: string) =>
      Array.from(
        html
          .slice(html.indexOf("<tbody"))
          .matchAll(/MuiSkeleton-root[^>]*style="width:([^;"]+)/g),
        ([, width]) => width,
      );

    it("keeps the server-rendered bar widths after hydration", () => {
      const serverWidths = serverSkeletonWidths(
        renderToString(inFreshStore({})),
      );
      const clientWidths = skeletonWidths(renderQueriesTable(inFreshStore({})));

      expect(serverWidths.length).toBeGreaterThan(0);
      expect(clientWidths).toEqual(serverWidths);
    });

    // the checkbox column holds a checkbox, not text, so its placeholder
    // stands in for the checkbox: same shape in every row, never a text bar
    it("shows the same checkbox-shaped placeholder in every row", () => {
      const container = renderQueriesTable(inFreshStore({}));
      const checkboxPlaceholders = Array.from(
        container.querySelectorAll<HTMLElement>("tbody tr"),
        (tr) => tr.querySelectorAll<HTMLElement>("td .MuiSkeleton-root")[1],
      ).filter(Boolean);

      expect(checkboxPlaceholders.length).toBeGreaterThan(1);
      checkboxPlaceholders.forEach((el) => {
        expect(el).toHaveClass("MuiSkeleton-rounded");
        expect(el.style.width).toBe(checkboxPlaceholders[0].style.width);
        expect(el.style.width).toBe(el.style.height);
      });
    });

    // uniform bars read as a generic loader; varied widths look like text
    it("varies the bar widths from row to row within a column", () => {
      const container = renderQueriesTable(inFreshStore({}));
      const queryNameBars = Array.from(
        container.querySelectorAll<HTMLElement>("tbody tr"),
        (tr) => tr.querySelectorAll<HTMLElement>("td .MuiSkeleton-root")[2]?.style.width,
      ).filter(Boolean);

      expect(queryNameBars.length).toBeGreaterThan(1);
      expect(new Set(queryNameBars).size).toBeGreaterThan(1);
    });
  });

  // note: removing tests because the designs have completey changed
  // - will be revisited in a new tasks
});
