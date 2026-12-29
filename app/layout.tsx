import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { AuthScreen } from "@/components/auth";
import { Shell } from "@/components/shell";
import { getUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: { default: "DeskBloom", template: "%s | DeskBloom" }, description: "Less strain. More gain." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#21122f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en">
      <body>
        {user ? <Shell key={user.id} user={user}>{children}</Shell> : <AuthScreen />}
      </body>
    </html>
  );
}
