import { AppHeader } from "@/shared/components/layout/AppHeader";
import { AppSidebar } from "@/shared/components/layout/AppSidebar";
import { useSidebar } from "@/shared/hooks/useSidebar";
import { Layout } from "antd";
import { Outlet } from "react-router-dom";

const { Content } = Layout;

export function MainLayout() {
  const sidebar = useSidebar();

  return (
    <Layout className="h-dvh min-h-0 overflow-hidden">
      <AppSidebar {...sidebar} />
      <Layout className="h-full min-h-0 min-w-0 flex-1 overflow-hidden">
        <AppHeader {...sidebar} />
        <Content className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-5">
          <div className="mx-auto min-h-full max-w-[1600px]">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}