import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Equipment status",
  description: "A local equipment status dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
