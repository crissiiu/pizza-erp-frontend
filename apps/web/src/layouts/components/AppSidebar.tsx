"use client";

import { Layout, Menu } from "antd";
import { useRouter } from "next/navigation";
import { getMenuItems } from "@/constants/menu.constant";
import { useAuthStore } from "@/stores/auth.store";
import { useActiveMenu } from "@/hooks/useActiveMenu";
import type { SidebarState } from "@/types/layout.type";
import { AppLogo } from "@/layouts/components/AppLogo";

const { Sider } = Layout;

export function AppSidebar({ collapsed, setCollapsed }: SidebarState) {
  const router = useRouter();
  const session = useAuthStore(state => state.session);
  const selectedKeys = useActiveMenu();

  return (
    <Sider
      trigger={null}
      collapsible
      collapsed={collapsed}
      width={240}
      breakpoint="lg"
      onBreakpoint={setCollapsed}
      className="select-none"
    >
      <AppLogo collapsed={collapsed} />
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={selectedKeys}
        defaultOpenKeys={["master-data"]}
        items={getMenuItems(session)}
        onClick={({ key }) => {
          if (key.startsWith("/")) router.push(key);
        }}
        className="border-r-0"
      />
    </Sider>
  );
}
