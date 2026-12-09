import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/admin/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin/leads");
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5">
        <h1 className="text-xl font-bold text-forest-600">Đại Dương Ban Mê</h1>
        <p className="mb-6 mt-1 text-sm text-gray-500">Đăng nhập trang quản trị</p>
        <LoginForm />
      </div>
    </main>
  );
}
