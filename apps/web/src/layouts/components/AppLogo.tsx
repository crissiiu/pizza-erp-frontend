"use client";

import { useAuthStore } from "@/stores/auth.store";
import { APP_NAME, APP_SHORT_NAME } from "@/constants/app.constant";

interface AppLogoProps {
  collapsed: boolean;
}

export function AppLogo({ collapsed }: AppLogoProps) {
  const config = useAuthStore(state => state.configuration);
  return (
    <div className="flex h-14 items-center justify-center border-b border-white/10 px-3">
      {config?.theme.logoUrl && !collapsed && <img src={config.theme.logoUrl} alt="Logo" className="mr-2 h-7 w-7 object-contain" referrerPolicy="no-referrer" />}
      <span className="truncate text-base font-semibold tracking-wide text-white">
        {collapsed ? APP_SHORT_NAME : config?.theme.title ?? APP_NAME}
      </span>
    </div>
  );
}
