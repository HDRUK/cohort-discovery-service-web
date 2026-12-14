import { Theme } from "@mui/material/styles";
import { SxProps } from "@mui/system";
import { focusOutline } from "@/config/theme";

export const containerSx = (isSelected: boolean): SxProps<Theme> => ({
  border: 1,
  borderColor: isSelected ? "blue" : "transparent",
  p: 1,
  mx: 0.625,
});

export const headerRowSx: SxProps<Theme> = {
  position: "relative",
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  width: "100%",
  minHeight: 40,
};

export const dragButtonSx: SxProps<Theme> = {
  cursor: "grab",
  mt: 0.25,
};

export const dragIconSx = (isDragging: boolean): SxProps<Theme> => ({
  opacity: isDragging ? 0 : 1,
});

export const deleteButtonSx: SxProps<Theme> = {
  cursor: "pointer",
  mt: 0.25,
};

export const deleteIconSx = (isDragging: boolean): SxProps<Theme> => ({
  opacity: isDragging ? 0 : 1,
});

export const skeletonSx = (
  width: number | string = "100%",
  height: number | string = "100%",
): SxProps<Theme> => ({
  mx: "auto",
  width,
  height,
});

export const cardSx = (
  isSelected: boolean,
  valid: boolean,
  isHighlighted: boolean,
): SxProps<Theme> => ({
  p: 2,
  border: 1,
  borderColor: valid ? "black" : "error.main",
  width: "100%",
  bgcolor: isSelected
    ? "background.default"
    : isHighlighted
      ? "highlight.main"
      : "white",
  "&:hover": {
    bgcolor: isSelected ? "background.default" : "highlight.main",
  },
  cursor: "pointer",
});

export const cardHeaderSx: SxProps<Theme> = {
  borderBottom: 1,
  borderColor: "divider",
  p: 0,
  m: 0,
  pb: 1,
};

export const chipSx: SxProps<Theme> = {
  bgcolor: "white",
};

export const headerActionSx: SxProps<Theme> = {
  display: "flex",
  alignItems: "center",
  gap: 1,
};

export const selectedCaptionSx: SxProps<Theme> = {
  zIndex: 1,
  position: "absolute",
  left: "50%",
  bottom: 0,
  transform: "translateX(-50%)",
  px: 0.75,
  py: 0.25,
  lineHeight: 1,
  bgcolor: "blue",
  color: "white",
};

export const operatorCardSx = (
  isSelected: boolean,
  isHighlighted: boolean,
): SxProps<Theme> => ({
  border: 0,
  bgcolor: isSelected
    ? undefined
    : isHighlighted
      ? "highlight.main"
      : "transparent",
  "&:hover": {
    bgcolor: isSelected ? undefined : "highlight.main",
    cursor: "pointer",
  },
  "&:focus-visible": (theme: Theme) => focusOutline(theme),
});
