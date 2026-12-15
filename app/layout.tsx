import type { Metadata } from "next";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource/orbitron/latin-800.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import "../src/tour/tour.css";
export const metadata: Metadata = {
  title: "VEHICLESEC | Automotive Security Academy",
  description:
    "Explore automotive cybersecurity with an interactive vehicle architecture, a six-level study map, simulated labs and a curated research library.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
