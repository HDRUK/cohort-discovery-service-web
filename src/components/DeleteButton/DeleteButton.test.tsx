import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import DeleteButton from "./DeleteButton";

describe("DeleteButton", () => {
  // Icon-only buttons have no text, so without a label screen readers
  // announce only "button" for a destructive action.
  it("has an accessible name by default", () => {
    render(<DeleteButton onClick={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("lets callers give a more specific name", () => {
    render(<DeleteButton aria-label="Delete workgroup" onClick={jest.fn()} />);

    expect(
      screen.getByRole("button", { name: "Delete workgroup" }),
    ).toBeInTheDocument();
  });
});
