import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pancake Auto-Reply Hub — Dashboard & Simulator",
  description: "Theo dõi hiệu suất vận hành và tỷ lệ tự động phản hồi khách hàng.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-theme="dark">
      <head>
        <link href="https://cdn.jsdelivr.net/npm/remixicon@3.5.0/fonts/remixicon.css" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
