import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import {
  Button,
  Checkbox,
  Switch,
  Tab,
  TableSortLabel,
  Tabs,
} from "@mui/material";
import { siteTheme } from "../theme";

const focusOutline = `2px solid ${siteTheme.palette.secondary.main}`;

describe("keyboard focus outline", () => {
  it.each([
    [
      "text button",
      <Button key="b" variant="text">
        Add rule
      </Button>,
      "button",
    ],
    [
      "outlined button",
      <Button key="b" variant="outlined">
        Refresh
      </Button>,
      "button",
    ],
    [
      "tab",
      <Tabs key="t" value={0}>
        <Tab label="Users" />
      </Tabs>,
      "tab",
    ],
    [
      "sort button",
      <TableSortLabel key="s" active>
        Name
      </TableSortLabel>,
      "button",
    ],
  ])("shows on a %s", async (_, control, role) => {
    render(<ThemeProvider theme={siteTheme}>{control}</ThemeProvider>);

    await userEvent.tab();

    const element = screen.getByRole(role);
    expect(element).toHaveFocus();
    expect(element).toHaveStyle({ outline: focusOutline });
  });

  it.each([
    ["checkbox", <Checkbox key="c" />, "checkbox"],
    ["switch", <Switch key="s" />, "switch"],
  ])("shows around a %s", async (_, control, role) => {
    render(<ThemeProvider theme={siteTheme}>{control}</ThemeProvider>);

    await userEvent.tab();

    // The real input is invisible, so the outline is drawn on the wrapper around it
    const input = screen.getByRole(role);
    expect(input).toHaveFocus();
    expect(input.parentElement).toHaveStyle({ outline: focusOutline });
  });
});
