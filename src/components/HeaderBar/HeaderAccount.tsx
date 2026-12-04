"use client";

import { Box, Skeleton, Typography } from "@mui/material";
import Image from "next/image";
import userIcon from "@/assets/user_logo.svg";
import PositionedMenu, { PositionedMenuItem } from "../PositionedMenu";
import { CombinedUser } from "@/types/api";

const ACCOUNT_SX = { display: "flex", alignItems: "center", gap: 1 };

interface HeaderAccountProps {
  user: CombinedUser | null;
  isPending: boolean;
  items: PositionedMenuItem[];
}

const HeaderAccount = ({ user, isPending, items }: HeaderAccountProps) => {
  if (isPending) {
    return (
      <Box sx={ACCOUNT_SX}>
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="text" width={80} />
      </Box>
    );
  }

  if (!user) return null;

  return (
    <Box sx={ACCOUNT_SX}>
      <PositionedMenu isIcon items={items}>
        <Image priority src={userIcon} alt="user icon" />
      </PositionedMenu>
      <Typography color="secondary.contrastText">{user.name}</Typography>
    </Box>
  );
};

export default HeaderAccount;
