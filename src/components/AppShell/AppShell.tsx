import { Box } from "@mui/material";
import TopMenu, { TopMenuTabs } from "@/components/TopMenu";
import HeaderBar from "@/components/HeaderBar";
import AccessBanner from "@/components/AccessBanner";
import Footer from "@/components/Footer";
import SupportPopOut from "@/components/SupportPopOut/SupportPopOut";
import { isStandalone } from "@/utils/modes";
import { Suspense } from "react";
import { getCopyrightText } from "@/utils/getCopyrightText";

const hideNav = process.env.HIDE_NAV === "1";
const applicationMode = process.env.APPLICATION_MODE;

const AppShell = async ({ children }: { children: React.ReactNode }) => {
  const standalone = isStandalone(applicationMode);

  const copyright = await getCopyrightText();

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "120vh",
        }}
      >
        {!standalone && <SupportPopOut />}

        {!hideNav && <HeaderBar />}

        {!hideNav && (
          <Suspense>
            <AccessBanner />
          </Suspense>
        )}

        <Box
          sx={{
            py: hideNav ? 0 : 1,
            px: hideNav ? 0 : 2,
            bgcolor: "background.paper",
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          }}
        >
          {!hideNav && (
            <Suspense fallback={<TopMenuTabs pathname={null} />}>
              <TopMenu />
            </Suspense>
          )}

          <Box
            component="main"
            sx={{
              flexGrow: 1,
              bgcolor: "secondary.main",
              p: 2,
              overflow: "auto",
            }}
          >
            {children}
          </Box>
        </Box>
      </Box>
      <Footer copyright={copyright} />
    </Box>
  );
};

export default AppShell;
