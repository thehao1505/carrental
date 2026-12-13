"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, Inbox, LoaderCircle, SearchCheck, Users, type LucideIcon } from "lucide-react";

const items = [
  { href: "/admin/leads", label: "Đơn & yêu cầu", icon: Inbox },
  { href: "/admin/customers", label: "Khách hàng", icon: Users },
  { href: "/admin/posts", label: "Bài viết", icon: FileText },
  { href: "/admin/seo", label: "SEO các trang", icon: SearchCheck },
  { href: "/admin/analytics", label: "Thống kê", icon: BarChart3 },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-1 px-2 pb-2 md:flex-col md:flex-nowrap md:px-3">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
              active ? "bg-forest-50 text-forest-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <NavIcon icon={Icon} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Swaps the link's icon for a spinner while its page is loading. */
function NavIcon({ icon: Icon }: { icon: LucideIcon }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
  ) : (
    <Icon className="size-4" aria-hidden="true" />
  );
}
