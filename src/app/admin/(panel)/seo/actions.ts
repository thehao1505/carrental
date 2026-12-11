"use server";

import { updateTag } from "next/cache";
import { requireUser } from "@/lib/admin/auth";
import { SITE_AUDIT_TAG } from "@/lib/admin/site-audit";

/** Drops the cached audit; the page reloads and scores every URL again. */
export async function rerunAudit() {
  await requireUser();
  updateTag(SITE_AUDIT_TAG);
}
