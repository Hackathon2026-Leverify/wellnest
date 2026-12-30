"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@/components/auth";
import { DownloadButton } from "@/components/desktop-app";
import { PageHead } from "@/components/ui";
import { approveWindowsApp } from "@/lib/app-actions";
import { setupText, useApp } from "@/lib/store";

/** The Windows app opens this in the browser, where the person is already signed in. It hands their account to the app. */
export default function ConnectApp() {
  const user = useUser();
  const s = useApp();
  const [state, setState] = useState<"busy" | "opened" | "failed" | "unasked">("busy");
  const began = useRef(false);
  const open = useCallback(async () => {
    const challenge = new URLSearchParams(location.search).get("app");
    if (!challenge) return setState("unasked");
    setState("busy");
    const code = await approveWindowsApp(challenge).catch(() => null);
    if (!code) return setState("failed");
    // The setup goes straight to the app on this computer. It isn't sent to the server.
    location.href = `deskbloom://connect?code=${code}&setup=${encodeURIComponent(setupText(s))}`;
    setState("opened");
  }, [s]);
  useEffect(() => { if (!began.current) { began.current = true; void open(); } }, [open]);

  if (state === "unasked") return <><PageHead title="Connect the Windows app">Open DeskBloom on your computer and choose Continue with my browser. It brings you back here.</PageHead><DownloadButton /></>;
  return (
    <>
      <PageHead title="Opening the Windows app">{`You'll be signed in there as ${user?.name} (${user?.email}).`}</PageHead>
      <section className="card max-w-2xl" role="status">
        {state === "busy" && <p>One moment…</p>}
        {state === "opened" && <><p>If your browser asks, choose <strong>Open DeskBloom</strong>. You can close this page once the app is open.</p><button className="btn btn-main mt-4" onClick={open}>Open DeskBloom</button></>}
        {state === "failed" && <><p>That didn't work. Check your connection and try again.</p><button className="btn btn-main mt-4" onClick={open}>Try again</button></>}
      </section>
      <p className="mt-4 text-muted">Didn't open the Windows app yourself just now? You can ignore this page.</p>
    </>
  );
}
