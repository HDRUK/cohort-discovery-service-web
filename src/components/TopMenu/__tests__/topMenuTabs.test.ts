import { TabType } from "@/components/TabsShell";
import {
  TOP_MENU_PLACEHOLDER_TAB,
  currentTopMenuTab,
} from "@/components/TopMenu/topMenuTabs";

const tab = (id: string, route?: string): TabType => ({
  id,
  label: id,
  href: id,
  route,
});

const COHORT_DISCOVERY = tab("/dashboard/new-query", "/dashboard");
const ADMIN = tab("/admin/workgroups", "/admin");
const HELP = tab("/help", "/help");

describe("currentTopMenuTab", () => {
  it("picks the tab whose route the path sits under", () => {
    expect(
      currentTopMenuTab([COHORT_DISCOVERY, ADMIN, HELP], "/admin/collections"),
    ).toBe(ADMIN.id);
  });

  it("matches whole path segments only", () => {
    expect(currentTopMenuTab([COHORT_DISCOVERY, ADMIN], "/administrator")).toBe(
      COHORT_DISCOVERY.id,
    );
  });

  it("selects the placeholder when no loaded tab matches the path", () => {
    expect(
      currentTopMenuTab(
        [COHORT_DISCOVERY, TOP_MENU_PLACEHOLDER_TAB, HELP],
        "/admin/collections",
      ),
    ).toBe(TOP_MENU_PLACEHOLDER_TAB.id);
  });

  it("prefers a matching tab over the placeholder", () => {
    expect(
      currentTopMenuTab(
        [COHORT_DISCOVERY, TOP_MENU_PLACEHOLDER_TAB, HELP],
        "/dashboard/new-query",
      ),
    ).toBe(COHORT_DISCOVERY.id);
  });

  it("falls back to the first tab when nothing matches", () => {
    expect(currentTopMenuTab([COHORT_DISCOVERY, HELP], "/profile")).toBe(
      COHORT_DISCOVERY.id,
    );
  });
});
