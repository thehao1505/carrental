import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getSession } from "@/lib/admin/auth";
import { liveSnapshot } from "@/features/admin/analytics/traffic";

/** JSON for the "Đang xem ngay" panel, polled every 15 s by live-panel.tsx. */
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await liveSnapshot(await getDb()), { headers: { "Cache-Control": "private, no-store" } });
}
