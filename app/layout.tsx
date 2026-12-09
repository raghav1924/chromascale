import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChromaScale — OKLCH Design Token, Contrast & Typography Studio",
  description:
    "Generate perceptually uniform OKLCH color scales, audit WCAG 2.2 AA/AAA contrast, compute fluid clamp() type scales, and export Tailwind v4 & shadcn/ui tokens.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
