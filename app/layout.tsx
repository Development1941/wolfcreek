import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wolf Creek Takeoff | Workflow POC",
  description: "Frontend proof of concept for pipeline drawing takeoff.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
