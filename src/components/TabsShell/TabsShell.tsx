"use client";

import * as React from "react";
import {
  Box,
  BoxProps,
  Tab,
  IconButton,
  Skeleton,
  Typography,
} from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import TabContext from "@mui/lab/TabContext";
import TabList from "@mui/lab/TabList";
import TabPanel from "@mui/lab/TabPanel";
import Link from "next/link";
import CloseIcon from "@mui/icons-material/Close";

import {
  rootSx as defaultRootSx,
  tabSx as defaultTabSx,
  tabHeaderSx as defaultTabHeaderSx,
  tabContentSx as defaultTabContentSx,
  tabListSx as defaultTabListSx,
  tabPanelSx,
  TAB_LABEL_SKELETON_WIDTH,
} from "./TabsShell.styles";
import { useRouter } from "next/navigation";
import { mergeSx } from "@/utils/helpers";

export type TabType = {
  page?: React.ReactNode;
  id?: string;
  label: string;
  icon?: React.ReactElement | string;
  iconOnly?: boolean;
  alignRight?: boolean;
  href?: string;
  route?: string;
  onCloseHref?: string;
  disabled?: boolean;
  // shows a placeholder bar instead of the label; screen readers still hear
  // the label, and the tab is marked aria-busy
  loading?: boolean;
  handleClose?: () => void;
};

type TabsShellProps = {
  tabs: TabType[];
  value?: number | string;
  sx?: BoxProps["sx"];
  tabSx?: BoxProps["sx"];
  tabHeaderSx?: BoxProps["sx"];
  tabListSx?: BoxProps["sx"];
  tabContentSx?: BoxProps["sx"];
  forceValue?: boolean;
  children?: React.ReactNode;
};

export default function TabsShell({
  tabs,
  value,
  sx,
  tabSx,
  tabHeaderSx,
  tabListSx,
  tabContentSx,
  forceValue = false,
  children,
}: TabsShellProps) {
  const router = useRouter();
  const [internalValue, setInternalValue] = React.useState(
    value ? value : tabs[0]?.id || 0,
  );
  const handleChange = (_: React.SyntheticEvent, newValue: string) => {
    if (value && value === internalValue) return;
    setInternalValue(newValue);
  };

  const pages = tabs.map((tab) => tab.page);

  const kids = React.Children.toArray(pages);

  const properValue = forceValue ? value || 0 : internalValue;

  return (
    <Box sx={mergeSx(defaultRootSx, sx)}>
      <TabContext value={properValue}>
        <Box
          sx={mergeSx(defaultTabHeaderSx, tabHeaderSx)}
          display="flex"
          flexDirection="row"
          justifyContent="space-between"
        >
          <TabList
            onChange={handleChange}
            allowScrollButtonsMobile
            sx={mergeSx(defaultTabListSx, tabListSx)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {tabs.map(
              (
                {
                  id,
                  label,
                  icon,
                  iconOnly,
                  href,
                  onCloseHref,
                  disabled = false,
                  loading = false,
                },
                i,
              ) => {
                return (
                  <Tab
                    disabled={disabled}
                    value={id || i}
                    key={id || label}
                    aria-label={iconOnly ? label : undefined}
                    aria-busy={loading || undefined}
                    icon={icon}
                    iconPosition="start"
                    label={
                      iconOnly && !onCloseHref ? undefined : (
                        <Typography
                          variant="body1"
                          component="span"
                          sx={mergeSx(
                            {
                              p: 0,
                              m: 0,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 0.5,
                              // lets the label shrink to fit the tab, so the
                              // text below can end in an ellipsis
                              minWidth: 0,
                            },
                            properValue === (id ?? i).toString()
                              ? { fontWeight: "600" }
                              : {},
                            disabled ? { display: "none" } : {},
                          )}
                        >
                          {!iconOnly && (
                            <Box
                              component="span"
                              sx={
                                loading
                                  ? visuallyHidden
                                  : {
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }
                              }
                            >
                              {label}
                            </Box>
                          )}
                          {!iconOnly && loading && (
                            <Skeleton
                              variant="text"
                              width={TAB_LABEL_SKELETON_WIDTH}
                              sx={{ display: "inline-block", flexShrink: 0 }}
                            />
                          )}
                          {onCloseHref && (
                            <IconButton
                              size="small"
                              aria-label={`Close ${label}`}
                              sx={{ p: 0.25, flexShrink: 0 }}
                              onClick={async (e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                router.replace(onCloseHref);
                              }}
                            >
                              <CloseIcon fontSize="small" />
                            </IconButton>
                          )}
                        </Typography>
                      )
                    }
                    component={href ? Link : "a"}
                    href={href ?? undefined}
                    sx={mergeSx(
                      defaultTabSx,
                      iconOnly ? { minWidth: 50 } : {},
                      i === tabs.findIndex((tab) => tab.alignRight)
                        ? { ml: "auto" }
                        : {},
                      tabSx,
                      disabled ? { display: "none" } : {},
                    )}
                    onClick={(e) => {
                      if (!href) e.preventDefault();
                    }}
                  />
                );
              },
            )}
          </TabList>
        </Box>

        {children && (
          <Box sx={mergeSx(defaultTabContentSx, tabContentSx)}>
            <Box sx={tabPanelSx}>{children}</Box>
          </Box>
        )}

        {kids.length > 0 && (
          <Box sx={mergeSx(defaultTabContentSx, tabContentSx)}>
            {kids.map((child, i) => (
              <TabPanel key={i} value={tabs[i]?.id || i} sx={tabPanelSx}>
                {child}
              </TabPanel>
            ))}
          </Box>
        )}
      </TabContext>
    </Box>
  );
}
