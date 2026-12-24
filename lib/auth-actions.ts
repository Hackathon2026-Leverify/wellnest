"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, createAccount, endSession } from "./server/auth";

export interface AuthState { errors: { name?: string; email?: string; password?: string; form?: string }; name: string; email: string }

const text = (f: FormData, key: string) => { const v = f.get(key); return typeof v === "string" ? v : ""; };
const isEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, "email").trim().toLowerCase(), password = text(form, "password");
  const errors: AuthState["errors"] = {};
  if (!isEmail(email)) errors.email = "Enter your email address, like name@company.com.";
  if (!password) errors.password = "Enter your password.";
  if (!Object.keys(errors).length) {
    // Longer than any password we accept, so don't spend time hashing it.
    const result = password.length > 128 ? "wrong" : await checkPassword(email, password);
    if (result === "wrong") errors.form = "That email and password don't match an account.";
    if (result === "paused") errors.form = "Too many tries. Wait 10 minutes, then try again.";
    if (result === "ok") revalidatePath("/", "layout");
  }
  return { errors, name: "", email };
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const name = text(form, "name").trim(), email = text(form, "email").trim().toLowerCase(), password = text(form, "password");
  const errors: AuthState["errors"] = {};
  if (!name) errors.name = "Enter your name.";
  else if (name.length > 40) errors.name = "Use 40 characters or fewer.";
  if (!isEmail(email)) errors.email = "Enter your email address, like name@company.com.";
  if (password.length < 10) errors.password = "Use at least 10 characters.";
  else if (password.length > 128) errors.password = "Use 128 characters or fewer.";
  if (!Object.keys(errors).length) {
    if ((await createAccount(name, email, password)) === "taken") errors.email = "There's already an account with this email. Sign in instead.";
    else revalidatePath("/", "layout");
  }
  return { errors, name, email };
}

export async function signOut() {
  await endSession();
  revalidatePath("/", "layout");
  redirect("/");
}
