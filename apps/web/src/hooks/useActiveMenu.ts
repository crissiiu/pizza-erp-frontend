"use client";

import { usePathname } from "next/navigation";
import { ROUTES } from "@/constants/route.constant";

export function useActiveMenu() {
  const pathname = usePathname();

  if (pathname.startsWith(ROUTES.products)) return [ROUTES.products];
  if (pathname.startsWith(ROUTES.reports)) return [ROUTES.reports];
  return [ROUTES.dashboard];
}
