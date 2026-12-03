import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import ActionMenuSection from "./ActionMenuSection";

describe("ActionMenuSection", () => {
  // Screen readers follow aria-controls to announce what a header expands.
  // An id with a space is read as two ids, so the link silently breaks.
  it("links the header to its content when the title has spaces", () => {
    render(
      <ActionMenuSection title="Query Building" defaultExpanded>
        Section content
      </ActionMenuSection>,
    );

    const header = screen.getByRole("button", { name: /query building/i });
    const controls = header.getAttribute("aria-controls") ?? "";

    expect(controls).not.toMatch(/\s/);
    expect(document.getElementById(controls)).toHaveTextContent(
      "Section content",
    );
  });

  // A scrolling panel must be focusable, or keyboard users cannot scroll
  // to the text below the fold.
  it("lets keyboard users reach a scrollable section", () => {
    render(
      <ActionMenuSection title="Guidance" fixedExpanded scrollable>
        Long guidance text
      </ActionMenuSection>,
    );

    expect(screen.getByText("Long guidance text")).toHaveAttribute(
      "tabindex",
      "0",
    );
  });
});
