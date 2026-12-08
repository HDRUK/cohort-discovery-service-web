import { getContrastRatio } from "@mui/material/styles";
import { siteTheme } from "../theme";

// WCAG 2.2 AA minimums: text (1.4.3) and icons (1.4.11)
const AA_TEXT_CONTRAST = 4.5;
const AA_NON_TEXT_CONTRAST = 3;

const { palette } = siteTheme;
const pageBackgrounds = [
  "#ffffff",
  palette.background.default,
  palette.background.paper,
];

describe("theme colour contrast", () => {
  it("text.secondary is readable on every page background", () => {
    for (const background of pageBackgrounds) {
      expect(
        getContrastRatio(palette.text.secondary, background),
      ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
    }
  });

  // Success chips, switches and buttons put white text on these
  it.each([
    ["success.main", palette.success.main],
    ["success.dark", palette.success.dark],
  ])("white text is readable on %s", (_, colour) => {
    expect(
      getContrastRatio(palette.success.contrastText, colour),
    ).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });

  it("success icons are visible on every page background", () => {
    for (const background of pageBackgrounds) {
      expect(
        getContrastRatio(palette.success.main, background),
      ).toBeGreaterThanOrEqual(AA_NON_TEXT_CONTRAST);
    }
  });
});
