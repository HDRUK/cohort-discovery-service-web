import { TabType } from "@/components/TabsShell";

export const TOP_MENU_PLACEHOLDER_TAB: TabType = {
  id: "top-menu-placeholder",
  label: "Loading",
  loading: true,
};

const isUnder = (pathname: string | null, matchPath: string): boolean =>
  !!pathname &&
  (pathname === matchPath || pathname.startsWith(`${matchPath}/`));

export const currentTopMenuTab = (
  tabs: TabType[],
  pathname: string | null,
): string | number => {
  const matching = tabs.find((tab) => {
    const matchPath = tab.route ?? tab.href;
    return !!matchPath && isUnder(pathname, matchPath);
  });

  return (
    matching?.id ?? tabs.find((tab) => tab.loading)?.id ?? tabs[0]?.id ?? 0
  );
};
