"use client";
import type { ReactNode } from "react";
import { useEffect } from "react";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { QueryProvider } from "./QueryProvider";
import { ThemeProvider } from "./ThemeProvider";
import { useAuthStore } from "@/stores/auth.store";
dayjs.locale("vi");
export function Providers({ children }: { children: ReactNode }) {
 useEffect(() => { useAuthStore.getState().restoreSession(); }, []);
 return <ThemeProvider><QueryProvider>{children}</QueryProvider></ThemeProvider>;
}
