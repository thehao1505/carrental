import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "../globals.css";
import "./admin.css";

/**
 * Root layout for the staff area. It sits beside app/[locale] rather than
 * inside it: no site header, footer, analytics or locale routing, and never
 * indexed.
 */

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s · Quản trị" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={`${geistSans.variable} font-sans antialiased bg-[#f4f6f5] text-gray-900`}>{children}</body>
    </html>
  );
}
