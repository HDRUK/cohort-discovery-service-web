import "@testing-library/jest-dom";
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MaterialReactTable, MRT_ColumnDef } from "material-react-table";
import { useTable } from "../useTable";

interface Row {
  name: string;
  count: number;
}

const COLUMNS: MRT_ColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "count", header: "Count" },
];

// a table that is still loading, so every cell shows a placeholder bar
const LoadingTable = ({
  columns = COLUMNS,
  enableRowSelection = true,
}: {
  columns?: MRT_ColumnDef<Row>[];
  enableRowSelection?: boolean;
}) => {
  const table = useTable<Row>({
    columns,
    data: [],
    enableRowSelection,
    state: { isLoading: true },
  });
  return <MaterialReactTable table={table} />;
};

// per row: [0] MRT's hidden select column, [1] the checkbox column, then data columns
const placeholdersInColumn = (container: HTMLElement, index: number) =>
  Array.from(container.querySelectorAll("tbody tr"), (tr) =>
    tr.querySelectorAll<HTMLElement>("td .MuiSkeleton-root").item(index),
  ).filter(Boolean);

// read from the raw HTML: emotion's inline <style> tags inside the table
// markup get moved by the HTML parser if the string is put into the DOM
const serverPlaceholderWidths = (html: string) =>
  Array.from(
    html
      .slice(html.indexOf("<tbody"))
      .matchAll(/MuiSkeleton-root[^>]*style="width:([^;"]+)/g),
    ([, width]) => width,
  );

// MRT's default gives each placeholder bar a new random width whenever it is
// created, so placeholders visibly jump when a table reloads. Every table
// built with useTable should get stable widths instead.
describe("useTable loading placeholders", () => {
  it("gives the bars the same widths on the server and in the browser", () => {
    const serverWidths = serverPlaceholderWidths(renderToString(<LoadingTable />));
    const browserWidths = Array.from(
      render(<LoadingTable />).container.querySelectorAll<HTMLElement>(
        "tbody .MuiSkeleton-root",
      ),
      (el) => el.style.width,
    );

    expect(serverWidths.length).toBeGreaterThan(0);
    expect(browserWidths).toEqual(serverWidths);
  });

  // uniform bars read as a generic loader; varied widths look like text.
  // Percentages fill the column instead of changing its width.
  it("varies text bar widths between rows, as percentages of the column", () => {
    const nameBars = placeholdersInColumn(render(<LoadingTable />).container, 2);
    const widths = nameBars.map((bar) => bar.style.width);

    expect(widths.length).toBeGreaterThan(1);
    expect(new Set(widths).size).toBeGreaterThan(1);
    widths.forEach((width) => expect(width).toMatch(/%$/));
  });

  // the checkbox column holds a checkbox, not text, and the checkbox is taller
  // than a text bar, so its placeholder stands in for the checkbox
  it("shows the same checkbox-shaped placeholder in every row of the checkbox column", () => {
    const checkboxPlaceholders = placeholdersInColumn(
      render(<LoadingTable />).container,
      1,
    );

    expect(checkboxPlaceholders.length).toBeGreaterThan(1);
    checkboxPlaceholders.forEach((el) => {
      expect(el).toHaveClass("MuiSkeleton-rounded");
      expect(el.style.width).toBe(checkboxPlaceholders[0].style.width);
      expect(el.style.width).toBe(el.style.height);
    });
  });
});
