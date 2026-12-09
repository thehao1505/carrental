import Link from "next/link";
import { requireUser } from "@/lib/admin/auth";
import { AdminNav } from "@/features/admin/admin-nav";
import { logout } from "../login/actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh md:flex">
      <aside className="border-b border-gray-200 bg-white md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:block md:px-5 md:py-6">
          <p className="font-bold text-forest-600">Đại Dương Ban Mê</p>
          <p className="hidden text-xs text-gray-500 md:mt-1 md:block">Xin chào, {user.name}</p>
        </div>
        <AdminNav />
        <div className="flex items-center gap-4 px-4 pb-3 md:absolute md:bottom-6 md:flex-col md:items-start md:gap-2 md:px-5 md:pb-0">
          <Link href="/admin/account" className="text-sm text-gray-500 hover:text-gray-900">
            Tài khoản
          </Link>
          <form action={logout}>
            <button type="submit" className="text-sm text-gray-500 hover:text-gray-900">
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
