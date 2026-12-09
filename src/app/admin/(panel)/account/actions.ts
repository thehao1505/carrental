"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { requireUser, startSession } from "@/lib/admin/auth";
import { hashPassword, verifyPassword } from "@/lib/admin/password";

export type FormState = { ok?: string; error?: string };

const MIN_PASSWORD = 10;

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (next.length < MIN_PASSWORD) return { error: `Mật khẩu mới cần ít nhất ${MIN_PASSWORD} ký tự.` };
  if (next.length > 200) return { error: "Mật khẩu mới quá dài." };
  if (next !== confirm) return { error: "Hai lần nhập mật khẩu mới không khớp." };
  if (next === current) return { error: "Mật khẩu mới phải khác mật khẩu hiện tại." };

  const db = await getDb();
  const { users } = schema;
  const [user] = await db.select().from(users).where(eq(users.id, session.uid)).limit(1);
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    return { error: "Mật khẩu hiện tại không đúng." };
  }

  // Whole seconds, to compare with the JWT's iat. Every cookie issued before
  // now stops working; this device gets a fresh one below.
  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(next), passwordChangedAt: changedAt })
    .where(eq(users.id, user.id));
  await startSession({ uid: user.id, name: user.name });
  revalidatePath("/admin/account");
  return { ok: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." };
}

export async function changeName(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireUser();
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  if (!name) return { error: "Cần có tên hiển thị." };
  const db = await getDb();
  await db.update(schema.users).set({ name }).where(eq(schema.users.id, session.uid));
  revalidatePath("/admin", "layout");
  return { ok: "Đã lưu tên." };
}
