import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/admin/auth";
import { dateTime } from "@/features/admin/format";
import { NameForm, PasswordForm } from "./account-forms";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage() {
  const session = await requireUser();
  const db = await getDb();
  const [user] = await db
    .select({ email: schema.users.email, name: schema.users.name, changedAt: schema.users.passwordChangedAt })
    .from(schema.users)
    .where(eq(schema.users.id, session.uid))
    .limit(1);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Tài khoản</h1>
        <p className="mt-1 text-sm text-gray-500">{user.email}</p>
      </div>
      <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
        <h2 className="mb-1 font-semibold">Đổi mật khẩu</h2>
        <p className="mb-4 text-sm text-gray-500">
          Đổi lần cuối {dateTime(user.changedAt)}. Sau khi đổi, mọi thiết bị khác đang đăng nhập sẽ bị đăng xuất.
        </p>
        <PasswordForm />
      </section>
      <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
        <h2 className="mb-4 font-semibold">Thông tin</h2>
        <NameForm name={user.name} />
      </section>
    </div>
  );
}
