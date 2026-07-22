import { NextResponse } from "next/server";
import { readdir } from "fs/promises";
import path from "path";

const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

// Lists whatever image files actually exist under /public/scenes/<slug>/, so
// the backdrop picker keeps working automatically as more images are added —
// no code change needed to pick up new files.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dir = path.join(process.cwd(), "public", "scenes", slug);

  try {
    const entries = await readdir(dir);
    const files = entries.filter((f) => IMAGE_EXTENSIONS.test(f));
    return NextResponse.json({ files });
  } catch {
    return NextResponse.json({ files: [] });
  }
}
