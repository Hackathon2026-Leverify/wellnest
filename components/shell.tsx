"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BookOpen, Brain, ChartColumn, Flower2, Footprints, House, ListChecks, Menu, Settings, ShieldCheck, TreePine, Users, Waves } from "lucide-react";
import { dayKey } from "@/lib/dates";
import { clearSample, ensureMissions, hasSample, openStore, storageWorks, totals, useStore, useToasts } from "@/lib/store";
import type { User } from "@/lib/types";
import { SignOut, UserProvider, useUser } from "./auth";
import { SessionNudge } from "./garden/session";
import { Onboarding } from "./onboarding";
import { Modal } from "./ui";

const NAV = [
  [{ href: "/", label: "My Dashboard", icon: House }, { href: "/missions", label: "Daily Missions", icon: ListChecks }, { href: "/garden", label: "My Garden", icon: Flower2 }],
  [
    { href: "/physical", label: "Physical Wellness", icon: Footprints }, { href: "/mental", label: "Mental Wellness", icon: Waves }, { href: "/brain", label: "Brain Gym", icon: Brain },
    { href: "/nature", label: "Nature Passport", icon: TreePine }, { href: "/connection", label: "Human Connection", icon: Users }, { href: "/development", label: "Personal Development", icon: BookOpen },
  ],
  [{ href: "/rewards", label: "Rewards & Achievements", icon: Award }, { href: "/progress", label: "My Progress", icon: ChartColumn }, { href: "/settings", label: "Settings", icon: Settings }],
];

const ADMIN_NAV = [{ href: "/admin", label: "Participants", icon: ShieldCheck }];

export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className="flex items-center gap-2.5">
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M20 24C19 13 11 9 5 9c0 9 6 15 15 15Z" fill={light ? "#8cc07f" : "#2f7d4f"} /><path d="M20 24C20 11 27 4 35 3c1 12-5 20-15 21Z" fill={light ? "#cfe3c4" : "#6fae5f"} /><path d="M3 23h34c0 9-7 15-17 15S3 32 3 23Z" fill="#a8613a" /><path d="M5 28c9 4 21 4 30 0M9 33c7 3 15 3 22 0M12 24c2 5 4 9 7 13M28 24c-2 5-4 9-7 13" stroke="#e3b778" strokeWidth="1.800" fill="none" strokeLinecap="round" /></svg>
    <span className={`font-display text-2xl font-semibold ${light ? "text-white" : "text-forest"}`}>Wellnest</span>
  </span>
);

function NavList({ path, onGo }: { path: string; onGo?: () => void }) {
  const groups = useUser()?.role === "admin" ? [...NAV, ADMIN_NAV] : NAV;
  return (
    <nav aria-label="Main" className="space-y-4">
      {groups.map((group, i) => (
        <ul key={i} className="space-y-0.5">
          {group.map(({ href, label, icon: Icon }) => {
            const on = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <li key={href}>
                <Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-2xl px-3.5 ${on ? "bg-forest font-semibold text-white" : "hover:bg-oat"}`}>
                  <Icon size={19} strokeWidth={1.9} aria-hidden="true" />{label}
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
  );
}

/** Re-renders when the local day changes, so an app left open overnight starts a fresh day. */
export function useToday() {
  const [d, set] = useState(() => dayKey());
  useEffect(() => {
    const check = () => set(dayKey());
    const t = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, []);
  return d;
}

export function Shell({ user, children }: { user: User; children: ReactNode }) {
  if (typeof window !== "undefined") openStore(user.id); // Before the first read, so nobody sees another account's data.
  const s = useStore();
  const path = usePathname();
  const today = useToday();
  const toasts = useToasts();
  const [menu, setMenu] = useState(false);
  const ready = !!s?.onboarded;
  const garden = path === "/garden"; // Fills the space beside the menu instead of sitting in the page column.
  useEffect(() => { if (ready) ensureMissions(today); }, [ready, today]);
  useEffect(() => { document.documentElement.classList.toggle("calm", !!s?.settings.reduceMotion); }, [s?.settings.reduceMotion]);
  useEffect(() => { window.scrollTo(0, 0); }, [path]);

  const live = (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4 ${garden ? "bottom-40 lg:bottom-24" : "bottom-24 lg:bottom-8"}`}>
      {toasts.map((t) => <div key={t.id} className="pop rounded-full bg-forest px-5 py-3 font-semibold text-white shadow-lg">{t.text}</div>)}
    </div>
  );

  if (!s) return (
    <div className="mx-auto max-w-5xl p-6" role="status" aria-label="Loading your space">
      <Logo />
      <div className="mt-8 h-64 rounded-[28px] bg-leaf" />
      <div className="mt-5 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-[22px] bg-oat" />)}</div>
    </div>
  );
  if (!s.onboarded) return <UserProvider value={user}><Onboarding />{live}</UserProvider>;

  const tabs = [NAV[0][0], NAV[0][1], NAV[1][0], NAV[1][2]];
  const short: Record<string, string> = { "/": "Home", "/missions": "Missions", "/brain": "Brain Gym", "/physical": "Move" };
  return (
    <UserProvider value={user}>
    <div className={`lg:grid lg:grid-cols-[284px_minmax(0,1fr)] ${garden ? "in-garden" : ""}`}>
      <a href="#main" className="btn btn-main sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto px-4 py-6 lg:flex">
        <Link href="/" className="mb-7 px-2"><Logo light={garden} /></Link>
        <NavList path={path} />
        <p className="mt-auto px-3.5 pt-6 text-soft"><strong className="font-display text-2xl text-forest tabular-nums">{totals(s).balance}</strong> LifePoints</p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pl-3.5 pt-3">
          <p className="min-w-0"><span className="block truncate font-semibold">{user.name}</span><span className="block truncate text-sm text-soft">{user.role === "admin" ? "Admin" : user.email}</span></p>
          <SignOut className="btn btn-text shrink-0" />
        </div>
      </aside>
      <div>
        <header className="flex items-center justify-between px-4 pt-4 lg:hidden">
          <Link href="/"><Logo /></Link>
          <span className="font-semibold text-forest tabular-nums">{totals(s).balance} points</span>
        </header>
        <main id="main" tabIndex={-1} className={garden ? "pt-4 outline-none lg:pt-0" : "mx-auto max-w-[1160px] px-4 pb-32 pt-6 outline-none sm:px-6 lg:px-8 lg:pb-16 lg:pt-8"}>
          {!storageWorks() && <p role="alert" className="mb-5 rounded-2xl bg-sand p-4"><strong>This browser isn't saving your data.</strong> You can use everything, but it will be gone when you close the page. Private windows often cause this.</p>}
          {hasSample(s) && (
            <div className={`flex flex-wrap items-center justify-between gap-x-4 bg-sand px-4 py-1.5 text-[#5c3318] ${garden ? "" : "mb-5 rounded-2xl"}`}>
              <span>You're looking at sample history from before today.</span>
              <button className="btn -mr-2 !px-3 underline underline-offset-4" onClick={clearSample}>Remove sample history</button>
            </div>
          )}
          {children}
        </main>
      </div>
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-cream pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ href, icon: Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm ${on ? "font-bold text-forest" : "text-soft"}`}><Icon size={22} strokeWidth={on ? 2.400 : 1.800} aria-hidden="true" />{short[href]}</Link>;
        })}
        <button onClick={() => setMenu(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 text-sm text-soft"><Menu size={22} aria-hidden="true" />More</button>
      </nav>
      {menu && <Modal title="Go to" onClose={() => setMenu(false)}><div className="mt-3"><NavList path={path} onGo={() => setMenu(false)} /></div></Modal>}
      <SessionNudge />
      {live}
    </div>
    </UserProvider>
  );
}
