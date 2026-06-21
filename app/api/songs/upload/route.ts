import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { audioDriveName, isAudioFilename, maxUploadBytes } from "@/lib/audio";
import {
  AuthError,
  META_FILE,
  createSubfolder,
  getDriveClient,
  getOrCreateRootFolder,
  listChildFolders,
  uploadBuffer,
} from "@/lib/drive";
import type { SongMeta } from "@/lib/types";
import { slugify, toTitle } from "@/lib/slug";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
};

async function uniqueSongId(
  drive: Awaited<ReturnType<typeof getDriveClient>>,
  rootId: string,
  base: string,
): Promise<string> {
  const folders = await listChildFolders(drive, rootId);
  const names = new Set(folders.map((f) => f.name));
  if (!names.has(base)) return base;
  let i = 1;
  while (names.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

export async function POST(req: NextRequest) {
  try {
    const drive = await getDriveClient();
    const rootId = await getOrCreateRootFolder(drive);
    const formData = await req.formData();
    const entries = formData.getAll("files");

    if (entries.length === 0) {
      return NextResponse.json({ error: "No se recibió ningún archivo" }, { status: 400 });
    }

    const uploaded: { id: string; title: string }[] = [];
    const errors: { name: string; error: string }[] = [];
    const limit = maxUploadBytes();

    for (const entry of entries) {
      if (!(entry instanceof File)) continue;
      const originalName = entry.name || "sin-nombre";

      try {
        if (!isAudioFilename(originalName)) {
          throw new Error("Formato no soportado");
        }
        if (entry.size === 0) throw new Error("Archivo vacío");
        if (entry.size > limit) throw new Error("Archivo demasiado grande");

        const stem = path.basename(originalName, path.extname(originalName));
        const songId = await uniqueSongId(drive, rootId, slugify(stem));
        const folderId = await createSubfolder(drive, rootId, songId);
        const audioName = audioDriveName(originalName);
        const ext = path.extname(audioName).toLowerCase();
        const now = new Date().toISOString();

        const bytes = Buffer.from(await entry.arrayBuffer());
        await uploadBuffer(drive, {
          name: audioName,
          mimeType: MIME[ext] ?? "application/octet-stream",
          parentId: folderId,
          data: bytes,
        });

        const meta: SongMeta = {
          id: songId,
          title: toTitle(stem),
          audioFile: audioName,
          createdAt: now,
          updatedAt: now,
        };

        await uploadBuffer(drive, {
          name: META_FILE,
          mimeType: "application/json",
          parentId: folderId,
          data: Buffer.from(JSON.stringify(meta, null, 2), "utf-8"),
        });

        uploaded.push({ id: songId, title: meta.title });
      } catch (err) {
        errors.push({
          name: originalName,
          error: err instanceof Error ? err.message : "Error desconocido",
        });
      }
    }

    if (uploaded.length === 0) {
      return NextResponse.json(
        { error: "No se pudo subir ningún archivo", errors },
        { status: 400 },
      );
    }

    return NextResponse.json({ uploaded, errors });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("/api/songs/upload error", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
