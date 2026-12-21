import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { Providers } from "@/contexts/Providers";
import "@/styles/globals.css";
export const metadata: Metadata = { title: "PizzaERP", description: "H? th?ng qu?n tr? n?i b?" };
export default function RootLayout({ children }: { children: ReactNode }) {
 return <html lang="vi"><body><AntdRegistry><Providers>{children}</Providers></AntdRegistry></body></html>;
}
