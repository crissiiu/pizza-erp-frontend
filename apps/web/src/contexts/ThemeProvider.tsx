"use client";

import { App as AntdApp, ConfigProvider } from "antd";
import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { antdLocale, antdTheme } from "@/constants/theme.constant";

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const config = useAuthStore(state => state.configuration);
  return (
    <ConfigProvider locale={antdLocale} theme={{...antdTheme, token:{...antdTheme.token, colorPrimary:config?.theme.primaryColor ?? antdTheme.token.colorPrimary}}}>
      <AntdApp>{children}</AntdApp>
    </ConfigProvider>
  );
}
