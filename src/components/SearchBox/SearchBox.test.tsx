import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchBox, { SearchBoxProps } from "./SearchBox";
import { DefaultProvider } from "@/providers/DefaultProvider";

const renderComponent = (props: Partial<SearchBoxProps> = {}) =>
  render(
    <DefaultProvider>
      <SearchBox collapsible={false} {...props} />
    </DefaultProvider>,
  );

const clearButton = () =>
  screen.queryByRole("button", { name: "Clear search" });
const submitButton = () =>
  screen.queryByRole("button", { name: "Submit search" });

describe("SearchBox clear button", () => {
  it("only offers to clear once there is text to clear", async () => {
    renderComponent({ onClear: jest.fn() });

    expect(clearButton()).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole("searchbox"), "asthma");

    expect(clearButton()).toBeInTheDocument();
  });

  it("empties the input, tells the parent, and removes the clear button", async () => {
    const onClear = jest.fn();
    renderComponent({ onClear });
    const input = screen.getByRole("searchbox");

    await userEvent.type(input, "asthma");
    await userEvent.click(clearButton()!);

    expect(input).toHaveValue("");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(clearButton()).not.toBeInTheDocument();
  });

  it("moves focus back to the input after clearing, so keyboard users don't lose their place", async () => {
    renderComponent({ onClear: jest.fn() });
    const input = screen.getByRole("searchbox");

    await userEvent.type(input, "asthma");
    await userEvent.click(clearButton()!);

    expect(input).toHaveFocus();
  });

  it("keeps the submit button for callers that don't opt in, so they can still submit with text entered", async () => {
    const onClickEndAdornment = jest.fn();
    renderComponent({ onClickEndAdornment });

    await userEvent.type(screen.getByRole("searchbox"), "asthma");

    expect(clearButton()).not.toBeInTheDocument();
    await userEvent.click(submitButton()!);
    expect(onClickEndAdornment).toHaveBeenCalledTimes(1);
  });

  it("shows the clear button for a controlled value and leaves resetting it to the parent", async () => {
    const onClear = jest.fn();
    renderComponent({ value: "asthma", onClear, onChange: jest.fn() });

    await userEvent.click(clearButton()!);

    expect(onClear).toHaveBeenCalledTimes(1);
    // The parent owns the value, so it stays until the parent updates it.
    expect(screen.getByRole("searchbox")).toHaveValue("asthma");
  });

  it("does not clear when the search action is disabled", async () => {
    const onClear = jest.fn();
    renderComponent({ defaultValue: "asthma", onClear, disabled: true });

    expect(clearButton()).toBeDisabled();
    // Force the click past `pointer-events: none` to check the handler ignores it too.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(clearButton()!);

    expect(onClear).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toHaveValue("asthma");
  });
});

describe("SearchBox icons", () => {
  const searchIcon = () => screen.queryByTestId("SearchIcon");

  it("leads with a search icon by default", () => {
    renderComponent();

    expect(searchIcon()).toBeInTheDocument();
  });

  it("clears with a close icon rather than a bin", () => {
    renderComponent({ defaultValue: "asthma", onClear: jest.fn() });

    expect(clearButton()).toContainElement(screen.getByTestId("CloseIcon"));
  });

  it("lets the caller replace the leading icon", () => {
    renderComponent({ startIcon: <span data-testid="custom-icon" /> });

    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
    expect(searchIcon()).not.toBeInTheDocument();
  });

  it("has no trailing button when there is nothing for it to do", () => {
    renderComponent();

    expect(submitButton()).not.toBeInTheDocument();
    expect(clearButton()).not.toBeInTheDocument();
  });

  it("keeps the trailing submit button, even when empty, for callers that submit with it", async () => {
    const onClickEndAdornment = jest.fn();
    renderComponent({ onClickEndAdornment });

    await userEvent.click(submitButton()!);

    expect(onClickEndAdornment).toHaveBeenCalledTimes(1);
  });
});

describe("SearchBox collapsing", () => {
  // aria-expanded only means something on the control that does the
  // expanding; on a plain container it is ignored by assistive tech.
  it("reports the expanded state on the expand/collapse button", async () => {
    const { container } = renderComponent({
      collapsible: true,
      defaultExpanded: false,
    });

    const toggle = screen.getByRole("button", { name: "Expand search" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);

    expect(
      screen.getByRole("button", { name: "Collapse search" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelectorAll("[aria-expanded]")).toHaveLength(1);
  });
});
