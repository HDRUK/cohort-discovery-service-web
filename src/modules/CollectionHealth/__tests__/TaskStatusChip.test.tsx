import { render, screen } from "@testing-library/react";
import TaskStatusChip from "../TaskStatusChip";

describe("TaskStatusChip", () => {
  it("labels a task the API blocked as blocked, not failed", () => {
    render(<TaskStatusChip status="blocked" />);

    expect(screen.getByText("Blocked")).toBeInTheDocument();
    expect(screen.queryByText("Failed")).not.toBeInTheDocument();
  });
});
