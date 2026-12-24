import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./globals.css";
import { Shell } from "@/components/shell";

export const metadata: Metadata = { title: "Wellnest", description: "Work better. Live better. Grow naturally." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17402f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
