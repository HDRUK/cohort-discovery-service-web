import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import SwimLane from "./SwimLane";

// A collapsed lane is still in the page, so without inert its controls stay in the Tab order while invisible
describe("SwimLane", () => {
  it("takes a collapsed lane out of keyboard and screen reader reach", () => {
    render(
      <SwimLane size={0}>
        <button>Hidden action</button>
      </SwimLane>,
    );

    const lane = screen.getByText("Hidden action").closest(".MuiGrid-root");
    expect(lane).toHaveAttribute("inert");
  });

  it("leaves a visible lane reachable", () => {
    render(
      <SwimLane size={4}>
        <button>Visible action</button>
      </SwimLane>,
    );

    const lane = screen.getByText("Visible action").closest(".MuiGrid-root");
    expect(lane).not.toHaveAttribute("inert");
  });
});
