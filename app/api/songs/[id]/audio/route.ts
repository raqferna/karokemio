import { NextRequest, NextResponse } from "next/server";
import { AuthError, downloadBuffer } from "@/lib/drive";
import { getSongFolder } from "@/lib/driveCatalog";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
};

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const { drive, files } = await getSongFolder(decodeURIComponent(id));
    const audio = files.find((f) => f.name?.startsWith("song."));
    if (!audio?.id || !audio.name) {
      return new NextResponse("Audio no encontrado", { status: 404 });
    }

    const ext = audio.name.slice(audio.name.lastIndexOf(".")).toLowerCase();
    const contentType = MIME[ext] ?? "application/octet-stream";
    const data = await downloadBuffer(drive, audio.id);
    const range = req.headers.get("range");

    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) return new NextResponse("Range inválido", { status: 416 });
      const start = match[1] === "" ? 0 : parseInt(match[1], 10);
      const end = match[2] === "" ? data.length - 1 : parseInt(match[2], 10);
      if (start > end || end >= data.length) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${data.length}` },
        });
      }
      const chunk = data.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(chunk.length),
          "Content-Range": `bytes ${start}-${end}/${data.length}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "no-store",
        },
      });
    }

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(data.length),
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return new NextResponse(err.message, { status: 401 });
    }
    return new NextResponse(
      err instanceof Error ? err.message : "Error desconocido",
      { status: 500 },
    );
  }
}
