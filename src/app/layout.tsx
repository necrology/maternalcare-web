import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MaternalCare",
  description: "Sistem Informasi Maternal Care",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
