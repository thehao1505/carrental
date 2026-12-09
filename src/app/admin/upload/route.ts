import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/admin/auth";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage } from "@/lib/admin/storage";

/**
 * Image upload for the post editor. Lives under /admin so the session cookie
 * (path=/admin) is sent and the proxy gates it; checked here again anyway.
 * The editor shrinks photos in the browser first, which keeps uploads well
 * under Vercel's 4.5 MB request limit.
 */
export async function POST(request: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  if (!IMAGE_TYPES[file.type]) return NextResponse.json({ error: "Chỉ nhận ảnh JPG, PNG, WebP, GIF, AVIF." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Ảnh quá lớn (tối đa 8 MB)." }, { status: 400 });

  try {
    const url = await saveImage(await file.arrayBuffer(), file.name, file.type);
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Tải ảnh lên thất bại." }, { status: 500 });
  }
}
