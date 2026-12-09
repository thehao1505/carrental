"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { endSession, startSession } from "@/lib/admin/auth";
import { verifyPassword } from "@/lib/admin/password";

/**
 * Failed logins per IP, per instance. Serverless instances don't share this,
 * so it slows guessing rather than stopping it; the scrypt cost does the rest.
 */
const failures = new Map<string, { count: number; until: number }>();
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const entry = failures.get(ip);
  if (entry && entry.count >= MAX_FAILURES && entry.until > Date.now()) {
    return { error: "Sai quá nhiều lần. Thử lại sau 15 phút." };
  }

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !ok) {
    const count = (entry && entry.until > Date.now() ? entry.count : 0) + 1;
    failures.set(ip, { count, until: Date.now() + LOCK_MS });
    return { error: "Email hoặc mật khẩu không đúng." };
  }

  failures.delete(ip);
  await startSession({ uid: user.id, name: user.name });
  redirect("/admin/leads");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
