"use client";
import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Lock, LogOut } from "lucide-react";
import { signIn, signOut, signUp, type AuthState } from "@/lib/auth-actions";
import type { User } from "@/lib/types";
import { Hills } from "./art";
import { Logo } from "./shell";
import { FieldError } from "./ui";

const UserContext = createContext<User | null>(null);
export const UserProvider = UserContext.Provider;
/** The signed-in person, for display. The server checks access itself. */
export const useUser = () => useContext(UserContext);

export const SignOut = ({ className = "btn btn-soft", icon = false }: { className?: string; icon?: boolean }) => (
  <form action={signOut}><button className={className} aria-label={icon ? "Sign out" : undefined} title={icon ? "Sign out" : undefined}>{icon ? <LogOut size={19} aria-hidden="true" /> : "Sign out"}</button></form>
);

/** The two-column layout shared by sign-in and the welcome questions. */
export function Welcome({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-rows-1">
      <aside className="relative flex flex-col lg:min-h-64 overflow-hidden bg-primary p-6 text-white sm:p-10">
        <Logo light />
        <div className="relative z-10 mt-7 max-w-md lg:mt-20">
          <p className="font-display text-3xl font-semibold leading-tight sm:text-5xl"><span className="inline-block">Less strain.</span> <span className="inline-block">More gain.</span></p>
          <p className="mt-4 hidden text-lg text-tint-soft sm:block">Small, voluntary things to do away from your screen, and a few worth doing on it.</p>
        </div>
        <Hills className="absolute inset-x-0 bottom-0 hidden h-[38%] w-full lg:block" />
      </aside>
      <main className="flex items-center p-6 sm:p-10">{children}</main>
    </div>
  );
}

const start: AuthState = { errors: {}, name: "", email: "" };

export function AuthScreen() {
  const [joining, setJoining] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else head.current?.focus(); }, [joining]);
  return (
    <Welcome>
      <div className="mx-auto w-full max-w-md">
        <h1 ref={head} tabIndex={-1} className="outline-none">{joining ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-lg text-muted">{joining ? "Then three quick steps to set up your day." : "Sign in to pick up where you left off."}</p>
        <AuthForm key={joining ? "up" : "in"} joining={joining} />
        <p className="mt-4 text-center">
          {joining ? "Already have an account?" : "New here?"}
          <button type="button" className="btn btn-text underline underline-offset-4" onClick={() => setJoining(!joining)}>{joining ? "Sign in" : "Create an account"}</button>
        </p>
      </div>
    </Welcome>
  );
}

function AuthForm({ joining }: { joining: boolean }) {
  const [{ errors, name, email }, action, pending] = useActionState(joining ? signUp : signIn, start);
  const [show, setShow] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [errors]);
  return (
    <form ref={form} action={action} noValidate className="mt-7 space-y-5">
      {joining && <div>
        <label htmlFor="an" className="font-semibold">Name</label>
        <input id="an" name="name" className="field mt-1.5" maxLength={40} autoComplete="name" defaultValue={name} aria-invalid={!!errors.name} aria-describedby="ane" />
        <FieldError id="ane">{errors.name}</FieldError>
      </div>}
      <div>
        <label htmlFor="ae" className="font-semibold">Email</label>
        <input id="ae" name="email" type="email" className="field mt-1.5" autoComplete={joining ? "email" : "username"} defaultValue={email} aria-invalid={!!errors.email} aria-describedby="aee" />
        <FieldError id="aee">{errors.email}</FieldError>
      </div>
      <div>
        <label htmlFor="ap" className="font-semibold">Password</label>
        <div className="relative mt-1.5">
          <input id="ap" name="password" type={show ? "text" : "password"} className="field !pr-20" autoComplete={joining ? "new-password" : "current-password"} aria-invalid={!!errors.password} aria-describedby="aph ape" />
          <button type="button" className="btn btn-text absolute right-1 top-0.5" aria-pressed={show} aria-label="Show password" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
        </div>
        {joining && <p id="aph" className="mt-1.5 text-muted">At least 10 characters.</p>}
        <FieldError id="ape">{errors.password}</FieldError>
      </div>
      {joining && <p className="flex gap-3 rounded-card bg-tint-soft p-4 text-primary"><Lock size={19} className="mt-0.5 shrink-0" aria-hidden="true" />Your admin can see your name, email and when you sign in. Colleagues see your name and XP on the leaderboard. Nobody else can see your moods or journal.</p>}
      <FieldError id="af">{errors.form}</FieldError>
      <button className="btn btn-main w-full" disabled={pending}>{pending ? "One moment" : joining ? "Create account" : "Sign in"}</button>
    </form>
  );
}
