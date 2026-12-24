import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./globals.css";
import { AuthScreen } from "@/components/auth";
import { Shell } from "@/components/shell";
import { getUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Wellnest", description: "Work better. Live better. Grow naturally." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17402f" };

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
