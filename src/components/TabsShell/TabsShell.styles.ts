import { SxProps, Theme } from "@mui/material/styles";

type Sx = SxProps<Theme>;

// Height of every tab bar: the header, the MUI Tabs root and each Tab.
// See docs/CONVENTIONS/tab-bar-height.md.
export const TAB_BAR_HEIGHT = 40;

// Width of the placeholder bar shown in place of a loading tab's label. Fixed,
// so the bar doesn't change between renders.
export const TAB_LABEL_SKELETON_WIDTH = 120;

export const rootSx: Sx = {
  display: "flex",
  flexDirection: "column",
  bgcolor: "background.default",
  height: "100%",
  minHeight: 0,
  overflow: "hidden",
};

// A fixed height stops a tab growing with its content; MUI's Tab is
// border-box with `overflow: hidden`, so content taller than this is clipped.
export const tabSx: Sx = {
  minWidth: 200,
  minHeight: TAB_BAR_HEIGHT,
  height: TAB_BAR_HEIGHT,
  px: 1,
  py: 0,
};

export const tabHeaderSx: Sx = {
  bgcolor: "white",
  height: TAB_BAR_HEIGHT,
};

export const tabContentSx: Sx = {
  display: "flex",
  flexDirection: "column",
  px: 2,
  flex: 1,
  minHeight: 0,
};

// MUI's Tabs root defaults to `minHeight: 48`.
export const tabListSx: Sx = {
  width: "100%",
  minHeight: TAB_BAR_HEIGHT,
  height: TAB_BAR_HEIGHT,
  "& .MuiTabs-indicator": {
    top: 0,
    bottom: "auto",
    bgcolor: "currentColor",
    opacity: 0.2,
  },
};

export const tabPanelSx: Sx = {
  px: 0,
  py: 1,
  flex: 1,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  "&[hidden]": {
    display: "none",
  },
};
