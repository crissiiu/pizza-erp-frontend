"use client";

import { Button, Result } from "antd";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/route.constant";

export function NotFoundPage() {
  const router = useRouter();

  return (
    <Result
      status="404"
      title="404"
      subTitle="Trang bạn yêu cầu không tồn tại."
      extra={<Button onClick={() => router.push(ROUTES.dashboard)}>Về tổng quan</Button>}
    />
  );
}
