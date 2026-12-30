"use client";
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { adoptSetup } from "@/lib/store";
import type { Profile } from "@/lib/types";

/** Always the newest installer. A release is made by .github/workflows/desktop.yml. */
const INSTALLER = "https://github.com/Hackathon2026-Leverify/wellnest/releases/latest/download/DeskBloom-Setup.exe";

/** What the Windows app offers this page. See desktop/site-preload.js. */
interface Bridge {
  setShift: (shift: { start: string; end: string; days: number[] } | null) => void;
  /** Opens the browser to sign in there. Automatic only counts the first time ever. Missing before version 1.3.2, like takeSetup. */
  signIn?: (automatic: boolean) => void;
  /** The answers given on the website, once, right after signing in through the browser. */
  takeSetup?: () => string | null;
}
const bridge = () => (window as unknown as { deskbloomApp?: Bridge }).deskbloomApp;

const never = () => () => {};
/** True in a browser on Windows. False inside the Windows app, on phones and on Macs. */
const useCanInstall = () => useSyncExternalStore(never, () => !bridge() && /Windows NT/.test(navigator.userAgent), () => false);

/** Tells the Windows app this person's shift, or that they haven't given one. Does nothing in a browser. */
export function useShareShift(profile: Profile | null | undefined) {
  const { workStart = "", workEnd = "", workDays = [] } = profile ?? {};
  const days = workDays.join();
  useEffect(() => {
    if (profile) bridge()?.setShift(days ? { start: workStart, end: workEnd, days: days.split(",").map(Number) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!profile, workStart, workEnd, days]);
}

/** Skips setup in the Windows app for someone who did it on the website. Runs before anything is painted. */
export function useAppSetup(needed: boolean) {
  useLayoutEffect(() => {
    const setup = needed && bridge()?.takeSetup?.();
    if (setup) adoptSetup(setup);
  }, [needed]);
}

/** On the app's sign-in screen: uses the account that is already signed in on the website. */
export function AppSignIn() {
  const can = useSyncExternalStore(never, () => !!bridge()?.signIn, () => false);
  useEffect(() => { bridge()?.signIn?.(true); }, []);
  return can && (
    <div className="mt-4 text-center">
      <button type="button" className="btn w-full border-[1.5px] border-white/45 text-white hover:bg-white/10" onClick={() => bridge()?.signIn?.(false)}>Continue with my browser</button>
      <p className="mt-2 text-sm text-muted">Already use DeskBloom on the website? No password needed.</p>
    </div>
  );
}

export function DownloadButton({ className = "" }: { className?: string }) {
  return useCanInstall() && <a href={INSTALLER} className={`btn btn-soft ${className}`}><Download size={18} aria-hidden="true" />Get the Windows app</a>;
}

export function DesktopAppCard() {
  return useCanInstall() && (
    <section id="windows-app" className="card mt-5" aria-labelledby="wa"><h2 id="wa">DeskBloom for Windows</h2>
      <p className="mt-1 max-w-2xl">Reminds you to move, drink water and refocus during your shift, even when this page is closed. It updates itself.</p>
      <DownloadButton className="mt-4" />
      <p className="mt-3 max-w-2xl text-sm text-muted">About 120 MB. Windows may say it doesn't recognise the app, because it isn't signed yet. If you got it from this button, choose More info, then Run anyway. The app signs in with this account. Moods, journal and progress saved in this browser stay here and don't move to the app.</p>
    </section>
  );
}
