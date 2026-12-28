"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { SignOut, useUser } from "@/components/auth";
import { Choice, FieldError, Modal, PageHead, Toggle } from "@/components/ui";
import { CAT_KEYS, CATS } from "@/lib/activities";
import { changeName } from "@/lib/auth-actions";
import { resetScore } from "@/lib/leaderboard-actions";
import { clearSample, deleteEverything, hasSample, setProfile, setSettings, toast, update, useApp } from "@/lib/store";

/** Set only for the hosted preview, where downloads are blocked. */
const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

export default function SettingsPage() {
  const s = useApp();
  const user = useUser();
  const saved = { ...s.profile, name: user?.name ?? s.profile.name }; // The name belongs to the account, the rest to this browser.
  const [p, setP] = useState(saved);
  const [saving, startSaving] = useTransition();
  const [err, setErr] = useState<Record<string, string>>({});
  const [ask, setAsk] = useState<"all" | "private" | null>(null);
  const dirty = JSON.stringify({ ...p, interests: 0, careerGoal: 0 }) !== JSON.stringify({ ...saved, interests: 0, careerGoal: 0 });
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (!p.name.trim()) x.name = "Enter a name.";
    if (!p.focus.length) x.focus = "Choose at least one focus area.";
    if (!p.workStart || !p.workEnd) x.hours = "Enter both times.";
    else if (p.workStart === p.workEnd) x.hours = "Start and finish can't be the same time.";
    setErr(x);
    if (Object.keys(x).length) return;
    const { interests, careerGoal, ...rest } = p;
    void interests; void careerGoal;
    const name = p.name.trim();
    startSaving(async () => {
      const wrong = name === saved.name ? null : await changeName(name).catch(() => "Your name couldn't be saved. Try again in a minute.");
      if (wrong) return setErr({ name: wrong });
      setProfile({ ...rest, name });
      setP({ ...p, name, interests: s.profile.interests, careerGoal: s.profile.careerGoal });
      toast("Changes saved.");
    });
  };
  const exportData = async () => {
    const text = JSON.stringify(s, null, 2);
    if (PREVIEW) return navigator.clipboard.writeText(text).then(() => toast("Copied to your clipboard."), () => toast("Your browser blocked copying."));
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      a.download = "deskbloom-my-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("Download started.");
    } catch { toast("The download was blocked. Check your browser's download settings."); }
  };
  return (
    <>
      <PageHead title="Settings">Your preferences and your data, in your control.</PageHead>
      <form onSubmit={save} noValidate className="card" aria-labelledby="pf">
        <h2 id="pf">About you</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="sn" className="font-semibold">Name</label><input id="sn" className="field mt-1.5" maxLength={40} value={p.name} aria-invalid={!!err.name} aria-describedby="snh sne" onChange={(e) => setP({ ...p, name: e.target.value })} /><p id="snh" className="mt-1.5 text-sm text-muted">Colleagues see this name on the leaderboard.</p><FieldError id="sne">{err.name}</FieldError></div>
          <div><label htmlFor="sw" className="font-semibold">Where you work</label><select id="sw" className="field mt-1.5" value={p.workStyle} onChange={(e) => setP({ ...p, workStyle: e.target.value as typeof p.workStyle })}>{["Remote", "Hybrid", "On-site"].map((v) => <option key={v}>{v}</option>)}</select></div>
          <div><label htmlFor="ws" className="font-semibold">Work starts</label><input id="ws" type="time" className="field mt-1.5" value={p.workStart} onChange={(e) => setP({ ...p, workStart: e.target.value })} aria-describedby="hre" /></div>
          <div><label htmlFor="we" className="font-semibold">Work ends</label><input id="we" type="time" className="field mt-1.5" value={p.workEnd} onChange={(e) => setP({ ...p, workEnd: e.target.value })} aria-describedby="hre" /></div>
        </div>
        <FieldError id="hre">{err.hours}</FieldError>
        <p className="mt-2 text-muted">Work hours are kept for the future desktop companion. Nothing uses them yet.</p>
        <p className="mb-2 mt-5 font-semibold">Focus areas</p>
        <div className="flex flex-wrap gap-2">{CAT_KEYS.map((c) => <button key={c} type="button" className="chip" aria-pressed={p.focus.includes(c)} onClick={() => setP({ ...p, focus: p.focus.includes(c) ? p.focus.filter((x) => x !== c) : [...p.focus, c] })}>{CATS[c].label}</button>)}</div>
        <FieldError id="fce">{err.focus}</FieldError>
        <p className="mb-2 mt-5 font-semibold">Longest activity to suggest</p>
        <Choice label="Longest activity" options={[5, 10, 15, 30].map((v) => ({ value: v, label: `${v} min` }))} value={p.minutes} onChange={(minutes) => setP({ ...p, minutes })} />
        <div className="mt-3 divide-y divide-line">
          <Toggle label="Seated or low-impact versions" hint="Only suggest activities that have one." checked={p.seated} onChange={(seated) => setP({ ...p, seated })} />
          <Toggle label="Keep me indoors" hint="Outdoor activities show their indoor version." checked={p.indoorOnly} onChange={(indoorOnly) => setP({ ...p, indoorOnly })} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3"><button className="btn btn-main" disabled={!dirty || saving}>{saving ? "Saving…" : "Save changes"}</button><span className="text-muted">{dirty ? "You have unsaved changes." : "New focus areas shape tomorrow's missions. Use \"Suggest a new set\" to apply them today."}</span></div>
      </form>
      <section className="card mt-5" aria-labelledby="ap"><h2 id="ap">App preferences</h2><p className="text-muted">These save straight away.</p>
        <div className="mt-2 divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3"><label htmlFor="mp" className="font-semibold">Missions suggested each day</label><select id="mp" className="field !w-auto" value={s.settings.missionsPerDay} onChange={(e) => setSettings({ missionsPerDay: +e.target.value })}>{[2, 3, 4, 5, 6, 7].map((v) => <option key={v}>{v}</option>)}</select></div>
          <Toggle label="Reduce motion" hint="Turns off animation. Your device's own setting is always respected." checked={s.settings.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} />
        </div></section>
      <section className="card mt-5" aria-labelledby="pr"><h2 id="pr">Privacy</h2>
        <div className="mt-2 divide-y divide-line">
          <Toggle label="Mood check-ins" hint="Turning this off hides them. Past check-ins stay until you delete them." checked={s.settings.moodCheckins} onChange={(moodCheckins) => setSettings({ moodCheckins })} />
          <Toggle label="Digital patterns" hint="Shows a simulated example on your dashboard. No real monitoring exists in this version." checked={s.settings.digitalInsights} onChange={(digitalInsights) => setSettings({ digitalInsights })} />
          <Toggle label="Coffee matching" hint="Off unless you choose it." checked={s.settings.socialMatching} onChange={(socialMatching) => setSettings({ socialMatching })} />
          <div className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">Leaderboard</p><p className="text-muted">Everyone with an account is on it. Colleagues see your name, level, XP, achievements, active weeks in a row, and how many activities you did this week in which areas. Mental Wellness is never named.</p></div><Link href="/leaderboard" className="btn btn-soft">Open leaderboard</Link></div>
        </div></section>
      <section className="card mt-5" aria-labelledby="ac"><h2 id="ac">Account</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="min-w-0 break-words"><strong>{user?.name}</strong><br /><span className="text-muted">{user?.email}{user?.role === "admin" && ", admin"}</span></p><SignOut /></div>
        <p className="mt-3 text-muted">Your admin can see your name, email and when you sign in.</p></section>
      <section className="card mt-5" aria-labelledby="dt"><h2 id="dt">Your data</h2><p className="mt-1 max-w-2xl">Your moods, journal and the activities you do are stored in this browser, unencrypted, so anyone using this browser profile could open them. The DeskBloom server keeps your account details, sign-in times and what the leaderboard needs: your XP, achievements, active weeks, this week's activity count and areas, and cheers.</p>
        <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-soft" onClick={exportData}>{PREVIEW ? "Copy my data" : "Export my data"}</button>{hasSample(s) && <button className="btn btn-soft" onClick={clearSample}>Remove sample history</button>}<button className="btn btn-danger" onClick={() => setAsk("private")}>Delete moods and journal</button><button className="btn btn-danger" onClick={() => setAsk("all")}>Delete everything</button></div></section>
      {ask && <Modal title={ask === "all" ? "Delete everything?" : "Delete moods and journal?"} onClose={() => setAsk(null)}><p className="mt-3">{ask === "all" ? "This removes your profile, XP, notes and history from this browser, and takes you back to the start. It also clears your XP, achievements and cheers from the leaderboard. Your account stays, and your name stays listed. It can't be undone." : "This removes every mood check-in, journal entry, gratitude list and field note. Your XP stays. It can't be undone."}</p>
        <div className="mt-5 flex gap-2"><button className="btn btn-danger" onClick={() => { if (ask === "all") { void resetScore().catch(() => "down").then((r) => r === "down" && toast("Your leaderboard XP couldn't be cleared. Use Delete everything again later.")); deleteEverything(); } else { update((x) => ({ ...x, moods: [], journal: [] })); toast("Moods and journal deleted."); } setAsk(null); }}>{ask === "all" ? "Delete everything" : "Delete them"}</button><button className="btn btn-text" onClick={() => setAsk(null)}>Keep my data</button></div></Modal>}
    </>
  );
}
