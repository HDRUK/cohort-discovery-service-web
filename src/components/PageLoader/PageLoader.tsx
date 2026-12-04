"use client";

import { Box, CircularProgress } from "@mui/material";
import { keyframes } from "@mui/material/styles";

const FADE_IN_DELAY_MS = 300;
const FADE_IN_DURATION_MS = 200;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const PageLoader = () => (
  <Box
    sx={{
      flex: 1,
      minHeight: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "secondary.contrastText",
      animation: `${fadeIn} ${FADE_IN_DURATION_MS}ms ease-in ${FADE_IN_DELAY_MS}ms both`,
    }}
  >
    <CircularProgress color="inherit" size={56} aria-label="Loading" />
  </Box>
);

export default PageLoader;
