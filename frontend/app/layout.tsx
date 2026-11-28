import type { Metadata } from "next";
import type { ReactNode } from "react";

import AppShell from "@/components/AppShell";

import "./globals.css";

export const metadata: Metadata = {
  title: "企业财务 Ontology 智能工作台",
  description: "数据源、元数据、治理、指标、知识、财务本体、自然语言问数、报告与安全脱敏一体化工作台",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
