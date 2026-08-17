import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Northline Roof Estimator",
  description: "A configuration-driven roof estimate planner for Columbus homeowners.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
