import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "마이 ERP",
  description: "개인사업자·소형 엔터테인먼트사를 위한 자금·손익 관리",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
