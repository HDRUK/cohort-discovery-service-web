"use client";

import { usePathname } from "next/navigation";
import TopMenuTabs from "./TopMenuTabs";

const TopMenu = () => <TopMenuTabs pathname={usePathname()} />;

export default TopMenu;
