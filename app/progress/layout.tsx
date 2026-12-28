import type { Metadata } from "next";

export const metadata: Metadata = { title: "My Progress" };
// The page itself runs in the browser, so its tab title is set here.
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
