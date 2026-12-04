import { SxProps, Theme } from "@mui/material/styles";

type Sx = SxProps<Theme>;

export const TAB_BAR_HEIGHT = 40;

export const TAB_LABEL_SKELETON_WIDTH = 120;

export const rootSx: Sx = {
  display: "flex",
  flexDirection: "column",
  bgcolor: "background.default",
  height: "100%",
  minHeight: 0,
  overflow: "hidden",
};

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
