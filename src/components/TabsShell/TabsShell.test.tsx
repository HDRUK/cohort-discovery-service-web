import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import TabsShell from "./TabsShell";

const mockReplace = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

const CLOSE_HREF = "/dashboard/new-query";

const renderClosableTab = () =>
  render(
    <TabsShell
      forceValue
      value="new-query"
      tabs={[
        { id: "new-query", label: "New Query", href: "/dashboard/new-query" },
        {
          id: "query-result-1",
          label: "Result: My Query",
          href: "/dashboard/query-result-1",
          onCloseHref: CLOSE_HREF,
        },
      ]}
    />,
  );

describe("TabsShell closable tabs", () => {
  beforeEach(() => {
    mockReplace.mockClear();
  });

  it("names the close button after the tab it closes", () => {
    renderClosableTab();

    expect(
      screen.getByRole("button", { name: "Close Result: My Query" }),
    ).toBeInTheDocument();
  });

  it("navigates to the close href without selecting the tab", () => {
    renderClosableTab();

    fireEvent.click(
      screen.getByRole("button", { name: "Close Result: My Query" }),
    );

    expect(mockReplace).toHaveBeenCalledWith(CLOSE_HREF);
    expect(screen.getByRole("tab", { name: /New Query/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
