"use client";

import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import useHdrukChrome from "@/hooks/useHdrukChrome";
import HdrukHeader from "./HdrukHeaderBar";
import DefaultHeaderBar from "./DefaultHeaderBar";

export const HeaderBar = () => {
  const showHdrukChrome = useHdrukChrome();

  return (
    <Box
      sx={(theme) => ({
        display: "contents",
        "& .MuiSkeleton-root": {
          bgcolor: alpha(theme.palette.secondary.contrastText, 0.3),
        },
      })}
    >
      {showHdrukChrome ? <HdrukHeader /> : <DefaultHeaderBar />}
    </Box>
  );
};
export default HeaderBar;
