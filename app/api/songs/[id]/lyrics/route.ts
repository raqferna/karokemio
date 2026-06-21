import { NextRequest, NextResponse } from "next/server";
import {
  AuthError,
  LYRICS_FILE,
  META_FILE,
  downloadText,
  findFileByName,
  uploadBuffer,
} from "@/lib/drive";
import { getSongFolder } from "@/lib/driveCatalog";
import type { SongMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const { drive, files } = await getSongFolder(decodeURIComponent(id));
    const lyricsFile = findFileByName(files, LYRICS_FILE);
    if (!lyricsFile?.id) {
      return NextResponse.json({ error: "Sin letra" }, { status: 404 });
    }
    const lyrics = await downloadText(drive, lyricsFile.id);
    return NextResponse.json({ lyrics });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error desconocido" },
      { status: 500 },
    );
  }
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const body = (await req.json()) as { lyrics?: string };
    if (!body.lyrics?.trim()) {
      return NextResponse.json({ error: "Falta lyrics" }, { status: 400 });
    }

    const { drive, folderId, files } = await getSongFolder(decodeURIComponent(id));
    const existing = findFileByName(files, LYRICS_FILE);

    await uploadBuffer(drive, {
      name: LYRICS_FILE,
      mimeType: "text/plain",
      parentId: folderId,
      data: Buffer.from(body.lyrics.trim(), "utf-8"),
      existingFileId: existing?.id ?? undefined,
    });

    const metaFile = findFileByName(files, META_FILE);
    if (metaFile?.id) {
      const meta = JSON.parse(await downloadText(drive, metaFile.id)) as SongMeta;
      meta.updatedAt = new Date().toISOString();
      await uploadBuffer(drive, {
        name: META_FILE,
        mimeType: "application/json",
        parentId: folderId,
        data: Buffer.from(JSON.stringify(meta, null, 2), "utf-8"),
        existingFileId: metaFile.id,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
