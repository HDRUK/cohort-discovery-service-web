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

  // aria-label on an element with no role is ignored by assistive tech and
  // flagged by axe, so the label must only sit on the button.
  it("does not put the label on a wrapper element", () => {
    const { container } = render(<RefreshButton text="Last updated" />);

    const labelled = container.querySelectorAll("[aria-label]");
    expect(labelled).toHaveLength(1);
    expect(labelled[0].tagName).toBe("BUTTON");
  });
});
