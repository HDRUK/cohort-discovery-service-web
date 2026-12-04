"use client";

import { AppBar, Toolbar, Box, Skeleton, Typography } from "@mui/material";
import Image from "next/image";
import Link from "next/link";
import userIcon from "@/assets/user_logo.svg";
import logo from "@branding/assets/logo.svg";
import branding from "@branding/branding.config";
import PositionedMenu, { PositionedMenuItem } from "../PositionedMenu";
import { useRouter } from "next/navigation";
import { useSessionUserState } from "@/contexts/SessionDataContext";
import { useApplicationMode } from "@/providers/ApplicationModeProvider";
import { routes } from "@/config/routes";
import { checkIsAdmin } from "@/utils/user";
import { getOrganisationUrl } from "@/config/externalLinks";
import useSignOut from "@/hooks/useSignOut";
import SignOutOverlay from "@/components/SignOutOverlay";

const ORGANISATION_URL = getOrganisationUrl();

const DefaultHeaderBar = () => {
  const router = useRouter();
  const { user, isPending } = useSessionUserState();
  const { isStandalone } = useApplicationMode();
  const { signOut, isSigningOut } = useSignOut();
  const logoHref =
    user || isPending ? routes.dashboardNewQuery() : routes.login;

  const links: PositionedMenuItem[] = [
    ...(isStandalone
      ? [
          {
            id: "profile",
            label: "My Profile",
            onClick: () => router.push(routes.profile),
          },
        ]
      : []),
    ...(checkIsAdmin(user)
      ? [
          {
            id: "config",
            label: "Configuration",
            onClick: () => router.push(routes.config),
          },
          {
            id: "regression",
            label: "Regression Tests",
            onClick: () => router.push(routes.adminRegression),
          },
          {
            id: "health",
                  label: "Collection Health",
                  onClick: () => router.push(routes.adminCollectionHealth),
                },
        ]
      : []),
    ...(isStandalone
      ? [
          {
            id: "logout",
            label: "Logout",
            onClick: signOut,
          },
        ]
      : [
          {
            id: "back",
            label: "Back",
            onClick: () => {
              router.push(ORGANISATION_URL);
            },
          },
        ]),
  ];

  return (
    <>
    <AppBar
      position="static"
      sx={(theme) => ({
        backgroundColor: theme.palette.secondary.main,
        color: theme.palette.secondary.contrastText,
        border: 0,
      })}
    >
      <Toolbar sx={{ justifyContent: "space-between" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Link href={logoHref} style={{ display: "flex", padding: "4px 0" }}>
            <Image height={30} priority src={logo} alt={branding.logoAlt} />
          </Link>
        </Box>

        {isPending && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Skeleton variant="circular" width={36} height={36} />
            <Skeleton variant="text" width={80} />
          </Box>
        )}

        {user && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <PositionedMenu isIcon items={links}>
              <Image priority src={userIcon} alt="user icon" />
            </PositionedMenu>
            <Typography color="secondary.contrastText">{user.name}</Typography>
          </Box>
        )}
      </Toolbar>
    </AppBar>
    <SignOutOverlay open={isSigningOut} />
    </>
  );
};

export default DefaultHeaderBar;
