import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import RefreshButton from "./RefreshButton";

describe("RefreshButton", () => {
  // The tooltip is turned off in production, so the button must carry its
  // own name rather than borrowing one from the tooltip.
  it("names the button itself, so it keeps its name without the tooltip", () => {
    render(<RefreshButton label="Refresh codes" />);

    expect(
      screen.getByRole("button", { name: "Refresh codes" }),
    ).toHaveAttribute("aria-label", "Refresh codes");
  });
});
