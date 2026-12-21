"use client";

import { AppHeader } from "@/layouts/components/AppHeader";
import { AppSidebar } from "@/layouts/components/AppSidebar";
import { useSidebar } from "@/hooks/useSidebar";
import { Layout } from "antd";
import type { ReactNode } from "react";

const { Content } = Layout;

export function MainLayout({ children }: { children: ReactNode }) {
  const sidebar = useSidebar();

  return (
    <Layout className="h-dvh min-h-0 overflow-hidden">
      <AppSidebar {...sidebar} />
      <Layout className="h-full min-h-0 min-w-0 flex-1 overflow-hidden">
        <AppHeader {...sidebar} />
        <Content className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-5">
          <div className="mx-auto min-h-full max-w-[1600px]">
            {children}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}