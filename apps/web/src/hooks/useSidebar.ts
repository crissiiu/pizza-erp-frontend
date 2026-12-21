"use client";

import { useState } from "react";
import type { SidebarState } from "@/types/layout.type";

export function useSidebar(): SidebarState {
  const [collapsed, setCollapsed] = useState(false);

  return {
    collapsed,
    setCollapsed,
    toggleCollapsed: () => setCollapsed((value) => !value),
  };
}
