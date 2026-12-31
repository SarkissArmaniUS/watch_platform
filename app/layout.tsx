import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import "@fontsource-variable/archivo";
import "./globals.css";
import { brand } from "@/brands";

export const metadata: Metadata = {
  title: `${brand.name}: ${brand.title}`,
  description: brand.intro,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const vars = Object.fromEntries(
    Object.entries(brand.colors).map(([name, value]) => [`--brand-${name}`, value]),
  ) as CSSProperties;
  return (
    <html lang={brand.language} style={vars}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
