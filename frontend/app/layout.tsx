import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gaia — Career workspace",
  description: "A human-approved workspace for thoughtful career applications.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
