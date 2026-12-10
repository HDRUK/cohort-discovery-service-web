"use client";

import { useEffect, useState, useMemo, useCallback } from "react";

import TabsShell from "@/components/TabsShell";
import { routes } from "../../config/routes";
import { TabType } from "../TabsShell/TabsShell";
import { checkIsAdmin } from "@/utils/user";
import { HelpIcon } from "@/icons/HelpIcon";
import HelpTooltip from "../HelpTooltip";
import { useApplicationMode } from "@/providers/ApplicationModeProvider";
import { TermDirectoryIcon } from "@/icons/TermDirectoryIcon";
import { Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useUiPreferences } from "@/store/uiPreferencesStore";
import { useSessionUserState } from "@/contexts/SessionDataContext";
import {
  TOP_MENU_PLACEHOLDER_TAB,
  currentTopMenuTab,
} from "./topMenuSelection";

interface TopMenuTabsProps {
  pathname: string | null;
}

export default function TopMenuTabs({ pathname }: TopMenuTabsProps) {
  const { user, isPending } = useSessionUserState();
  const { isStandalone } = useApplicationMode();

  const dismissed = useUiPreferences((s) => s.dismissed.termDirectoryTooltip);
  const dismiss = useUiPreferences((s) => s.dismiss);
  const dismissTooltip = useCallback(
    () => dismiss("termDirectoryTooltip"),
    [dismiss],
  );

  const [openTDTooltip, setOpenTDTooltip] = useState(false);

  useEffect(() => {
    if (!dismissed) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpenTDTooltip(true);
    }

    const id = setTimeout(() => {
      setOpenTDTooltip(false);
      dismissTooltip();
    }, 10000);
    return () => clearTimeout(id);
  }, [dismissTooltip, dismissed]);

  const userCustodians = useMemo(
    () => user?.custodians ?? [],
    [user?.custodians],
  );

  const tabs = useMemo<TabType[]>(() => {
    const baseTabs = [
      {
        id: routes.dashboardNewQuery(),
        label: "Cohort Discovery",
        href: routes.dashboardNewQuery(),
        route: routes.dashboard,
        page: null,
      },
      ...(isPending ? [TOP_MENU_PLACEHOLDER_TAB] : []),
      ...userCustodians.map((uc) => ({
        id: routes.teamHosts(uc.pid),
        label: `${uc.name} Management`,
        href: routes.teamHosts(uc.pid),
        route: routes.teamHome(uc.pid),
        page: null,
      })),
      ...(user && isStandalone
        ? [
            {
              id: routes.profile,
              label: "My Account",
              href: routes.profile,
              page: null,
            },
          ]
        : []),
      ...(checkIsAdmin(user)
        ? [
            {
              id: routes.admin,
              label: "Admin",
              href: routes.adminWorkgroups,
              route: routes.admin,
              page: null,
            },
          ]
        : []),
      {
        id: routes.help(),
        label: "Help",
        href: routes.help(),
        route: routes.help(),
        page: null,
        icon: (
          <HelpTooltip
            title={
              <Typography component="span" fontWeight={700}>
                Tool guidance can be found here
              </Typography>
            }
            placement="left"
            sx={{ zIndex: 1250 }}
          >
            <HelpIcon />
          </HelpTooltip>
        ),
        iconOnly: true,
        alignRight: true,
      },
      {
        id: routes.termDirectory,
        label: "Term Directory",
        href: routes.termDirectory,
        route: routes.termDirectory,
        page: null,
        icon: (
          <HelpTooltip
            title={
              <Stack
                direction="row"
                spacing={0.5}
                alignItems="center"
                useFlexGap
                flexWrap="wrap"
              >
                <Typography
                  component="span"
                  fontWeight={700}
                  sx={{ color: "yellowCustom.main" }}
                >
                  New!
                </Typography>
                <Typography component="span" fontWeight={700}>
                  Term Directory
                </Typography>
              </Stack>
            }
            placement="left"
            open={(openTDTooltip && !!user) || !dismissed}
            onOpen={() => setOpenTDTooltip(true)}
            onClose={() => setOpenTDTooltip(false)}
            sx={{ zIndex: 1250 }}
          >
            <TermDirectoryIcon />
          </HelpTooltip>
        ),
        iconOnly: true,
        alignRight: true,
      },
    ];

    return baseTabs;
  }, [dismissed, isPending, isStandalone, openTDTooltip, user, userCustodians]);

  const currentTabValue = currentTopMenuTab(tabs, pathname);

  return (
    <>
      <TabsShell
        forceValue
        tabs={tabs}
        value={currentTabValue}
        sx={{ height: "auto" }}
        tabSx={(theme) => ({
          "& .MuiSvgIcon-root": {
            color: theme.palette.tooltip?.main,
          },
          "&.Mui-selected": {
            bgcolor: theme.palette.secondary.main,
            color: theme.palette.secondary.contrastText,
            "& .MuiSvgIcon-root": {
              color: "inherit",
            },
            "& .MuiSkeleton-root": {
              bgcolor: alpha(theme.palette.secondary.contrastText, 0.3),
            },
            // The default focus outline is the same blue as the selected tab, so it was invisible here and is made white instead
            "&.Mui-focusVisible": {
              outlineColor: theme.palette.secondary.contrastText,
            },
          },
        })}
        tabHeaderSx={(theme) => ({
          backgroundColor: theme.palette.background.paper,
          pr: 2,
        })}
      />
    </>
  );
}
