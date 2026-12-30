"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BookOpen, Brain, ChartColumn, Footprints, House, ListChecks, Menu, Settings, ShieldCheck, TreePine, Trophy, Users, Waves } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { checklist } from "@/lib/checklist";
import { dayKey } from "@/lib/dates";
import { scoreOf } from "@/lib/leaderboard";
import { syncScore } from "@/lib/leaderboard-actions";
import { clearSample, ensureMissions, hasSample, openStore, setBoard, storageWorks, uid, useStore, useToasts } from "@/lib/store";
import type { User } from "@/lib/types";
import { useStart } from "./activity";
import { SignOut, UserProvider, useUser } from "./auth";
import { Checklist, TodoCard } from "./checklist";
import { DownloadButton, useAppSetup, useShareShift } from "./desktop-app";
import { Onboarding } from "./onboarding";
import { Modal } from "./ui";

const NAV = [
  [{ href: "/", label: "My Dashboard", icon: House }, { href: "/missions", label: "Daily Missions", icon: ListChecks }],
  [
    { href: "/physical", label: "Physical Wellness", icon: Footprints }, { href: "/mental", label: "Mental Wellness", icon: Waves }, { href: "/brain", label: "Brain Gym", icon: Brain },
    { href: "/nature", label: "Nature Passport", icon: TreePine }, { href: "/connection", label: "Human Connection", icon: Users }, { href: "/development", label: "Personal Development", icon: BookOpen },
  ],
  [{ href: "/rewards", label: "Rewards & Achievements", icon: Award }, { href: "/leaderboard", label: "Leaderboard", icon: Trophy }, { href: "/progress", label: "My Progress", icon: ChartColumn }, { href: "/settings", label: "Settings", icon: Settings }],
];

const ADMIN_NAV = [{ href: "/admin", label: "Participants", icon: ShieldCheck }];

export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className="flex items-center gap-2.5">
    <svg viewBox="0 0 239 239" width="40" height="40" className="shrink-0" aria-hidden="true"><path d="M108 122L10 122Q5 122 5 127L5 224Q5 229 10 229L72 229C113 229 141 201 141 160L141 120L119 120L119 160C119 189 101 207 72 207L27 207L27 144L108 144Z" fill={light ? "#fff" : "var(--color-primary-deep)"} /><path d="M62 27C110 26 141 58 141 106L141 120L119 120L119 116C81 111 57 77 62 27ZM152 144L152 119C152 79 181 55 227 55C228 88 218 112 194 125C218 130 234 150 234 177C234 208 211 229 181 229L116 229C126 224 135 217 141 207L180 207C199 207 211 194 211 176C211 158 199 144 180 144Z" fill={light ? "var(--color-tint)" : "var(--color-violet)"} /><path d="M161 10C173 22 180 36 181 52C166 59 155 69 150 82C147 69 140 58 130 49C136 33 146 20 161 10Z" fill={light ? "var(--color-highlight)" : "var(--color-secondary)"} /></svg>
    <span className={`font-display text-2xl font-semibold ${light ? "text-white" : "text-primary"}`}>DeskBloom</span>
  </span>
);

function NavList({ path, cheers, onGo }: { path: string; cheers: number; onGo?: () => void }) {
  const groups = useUser()?.role === "admin" ? [...NAV, ADMIN_NAV] : NAV;
  return (
    <nav aria-label="Main" className="space-y-4">
      {groups.map((group, i) => (
        <ul key={i} className="space-y-0.5">
          {group.map(({ href, label, icon: Icon }) => {
            const on = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <li key={href}>
                <Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-ctl px-3 lg:min-h-10 ${on ? "bg-primary/14 font-semibold text-primary-deep" : "text-muted hover:bg-tint-soft hover:text-ink"}`}>
                  <Icon size={20} strokeWidth={on ? 2.2 : 1.8} className={`shrink-0 ${on ? "text-primary" : ""}`} aria-hidden="true" />{label}
                  {href === "/leaderboard" && cheers > 0 && <span className="ml-auto min-w-6 rounded-full bg-highlight px-1.5 text-center text-sm font-semibold text-ink">{cheers}<span className="sr-only"> new {cheers === 1 ? "cheer" : "cheers"}</span></span>}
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
  const [todo, setTodo] = useState(false);
  const { start, player } = useStart();
  const ready = !!s?.onboarded;
  useAppSetup(!!s && !s.onboarded);
  useShareShift(ready ? s.profile : null);
  useEffect(() => { if (ready) ensureMissions(today); }, [ready, today]);
  // The desktop reminders open an activity with ?start=<id>. It is taken off the address, so a reload does not start it again.
  useEffect(() => {
    const a = ready && getActivity(new URLSearchParams(location.search).get("start") ?? "");
    if (!a) return;
    window.history.replaceState(null, "", location.pathname);
    start(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => { document.documentElement.classList.toggle("calm", !!s?.settings.reduceMotion); }, [s?.settings.reduceMotion]);
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, [path]);

  // Keep the leaderboard up to date with this browser, and hear about new cheers.
  const [got, setGot] = useState(0);
  const device = s?.board.device;
  const score = s?.onboarded ? JSON.stringify(scoreOf(s, today)) : null;
  useEffect(() => {
    if (!score) return;
    if (!device) return setBoard({ device: uid() });
    const { xp, wins, week } = JSON.parse(score) as ReturnType<typeof scoreOf>;
    syncScore(device, xp, wins, week).then((n) => n !== null && setGot(n), () => {});
  }, [score, device]);
  const cheers = Math.max(0, got - (s?.board.seen ?? 0));

  const live = (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-8">
      {toasts.map((t) => <div key={t.id} className="pop rounded-ctl bg-primary px-5 py-3 font-semibold text-white">{t.text}</div>)}
    </div>
  );

  if (!s) return (
    <div className="mx-auto max-w-5xl p-6" role="status" aria-label="Loading your space">
      <Logo />
      <div className="mt-8 h-64 rounded-card bg-tint-mid" />
      <div className="mt-5 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-card bg-line" />)}</div>
    </div>
  );
  if (!s.onboarded) return <UserProvider value={user}><Onboarding />{live}</UserProvider>;

  const tasks = checklist(s, today);
  const left = tasks.filter((t) => !t.done).length;
  const tabs = [NAV[0][0], NAV[0][1], NAV[1][0], NAV[1][2]];
  const names: Record<string, string> = { "/": "Home", "/missions": "Missions", "/brain": "Brain Gym", "/physical": "Physical" };
  return (
    <UserProvider value={user}>
    <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <a href="#main" className="btn btn-main sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-primary/12 px-3 py-5 lg:flex">
        <Link href="/" className="mb-5 px-2"><Logo /></Link>
        <div className="-mx-1 min-h-32 flex-1 overflow-y-auto px-1 pb-2 [scrollbar-width:thin]"><NavList path={path} cheers={cheers} /></div>
        <button onClick={() => setTodo(true)} className="btn btn-soft mt-2 w-full shrink-0 rail:hidden"><ListChecks size={18} aria-hidden="true" />{left ? `${left} still to do today` : "All done for today"}</button>
        <DownloadButton className="mt-2 w-full shrink-0" />
        <div className="mt-3 flex items-center gap-3 border-t border-primary/12 pl-1 pt-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white font-bold text-primary-deep shadow-card" aria-hidden="true">{[...user.name.trim()][0]?.toUpperCase()}</span>
          <p className="min-w-0 grow"><span className="block truncate font-semibold">{user.name}{user.role === "admin" && <span className="font-normal text-muted">, admin</span>}</span><span className="block truncate text-sm text-muted" title={user.email}>{user.email}</span></p>
          <SignOut icon className="btn btn-text w-11 shrink-0 !px-0" />
        </div>
      </aside>
      <div>
        <header className="flex items-center justify-between px-4 pt-4 lg:hidden">
          <Link href="/"><Logo /></Link>
          <button onClick={() => setTodo(true)} aria-label={`Still to do today: ${left} left`} className="btn btn-soft tabular-nums"><ListChecks size={18} aria-hidden="true" />{left} left</button>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-[1160px] px-4 pb-32 pt-6 outline-none sm:px-6 lg:pb-16 rail:max-w-[1440px]">
          {!storageWorks() && <p role="alert" className="mb-5 rounded-card bg-note p-4"><strong>This browser isn't saving your data.</strong> You can use everything, but it will be gone when you close the page. Private windows often cause this.</p>}
          {hasSample(s) && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 rounded-card bg-note px-4 py-1.5">
              <span>You're looking at sample history from before today.</span>
              <button className="btn -mr-2 !px-3 underline underline-offset-4" onClick={clearSample}>Remove sample history</button>
            </div>
          )}
          {/* The home page has a panel of its own, with the leaderboard above the checklist. */}
          {path === "/" ? children : (
            <div className="rail:grid rail:grid-cols-[minmax(0,1fr)_var(--panel)] rail:gap-x-5">
              <div className="min-w-0">{children}</div>
              <aside aria-label="Today" className="sticky top-6 hidden self-start rail:block"><TodoCard tasks={tasks} onStart={start} /></aside>
            </div>
          )}
        </main>
      </div>
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ href, icon: Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${on ? "font-bold text-primary" : "text-muted"}`}><Icon size={22} strokeWidth={on ? 2.400 : 1.800} aria-hidden="true" />{names[href]}</Link>;
        })}
        <button onClick={() => setMenu(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs text-muted"><Menu size={22} aria-hidden="true" />More</button>
      </nav>
      {menu && <Modal title="Go to" onClose={() => setMenu(false)}><div className="mt-3"><NavList path={path} cheers={cheers} onGo={() => setMenu(false)} /></div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4"><p className="min-w-0"><span className="block truncate font-semibold">{user.name}</span><span className="block truncate text-sm text-muted">{user.email}</span></p><SignOut className="btn btn-soft whitespace-nowrap" /></div></Modal>}
      {todo && <Modal title="Still to do today" onClose={() => setTodo(false)}><div className="-mx-2 mt-3"><Checklist tasks={tasks} onStart={start} onGo={() => setTodo(false)} /></div></Modal>}
      {player}
      {live}
    </div>
    </UserProvider>
  );
}
