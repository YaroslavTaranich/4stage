import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "4stage", template: "%s | 4stage" },
  description: "SEO landing pages MVP",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}

