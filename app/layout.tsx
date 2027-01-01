import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../public/styles.css";

export const metadata: Metadata = {
  title: "Lumen Desk · skill vs agent",
  description: "Stub-mode Slack simulator that shows whether a sales request stays a skill or escalates to an agent.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
