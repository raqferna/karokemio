"use client";

import { useEffect, useState } from "react";
import type { Song } from "@/lib/types";
import { FileText, Plus } from "./icons";

type Props = {
  song: Song | null;
  onAddLyrics: () => void;
};

export default function LyricsViewer({ song, onAddLyrics }: Props) {
  const [lyrics, setLyrics] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!song?.hasLyrics) {
      setLyrics(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetch(`/api/songs/${encodeURIComponent(song.id)}/lyrics`)
      .then(async (res) => {
        if (!res.ok) throw new Error("No se pudo cargar la letra");
        const data = await res.json();
        if (!cancelled) setLyrics(data.lyrics ?? "");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error");
          setLyrics(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [song?.id, song?.hasLyrics, song?.modifiedAt]);

  if (!song) {
    return (
      <div className="grid h-full min-h-[40vh] place-items-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center text-white/50">
        <div>
          <FileText className="mx-auto mb-3 h-10 w-10 text-white/30" />
          <p className="text-sm">Elige una canción para ver su letra.</p>
        </div>
      </div>
    );
  }

  if (!song.hasLyrics) {
    return (
      <div className="grid h-full min-h-[40vh] place-items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
        <div className="max-w-sm">
          <FileText className="mx-auto mb-3 h-10 w-10 text-white/30" />
          <h3 className="text-base font-medium text-white/90">
            Esta canción no tiene letra todavía
          </h3>
          <p className="mt-1 text-sm text-white/50">
            Búscala en internet o pégala manualmente. Se guardará como{" "}
            <code className="rounded bg-white/10 px-1">lyrics.txt</code> en tu
            carpeta de Drive.
          </p>
          <button
            onClick={onAddLyrics}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-500/30 transition hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" />
            Añadir letra
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[40vh] flex-col gap-3">
      <div className="flex items-center gap-2 text-sm text-white/70">
        <FileText className="h-4 w-4 text-violet-300" />
        <span className="truncate">{song.title} — lyrics.txt</span>
      </div>
      <div className="scroll-fancy grow overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        {loading ? (
          <p className="text-sm text-white/50">Cargando letra desde Drive…</p>
        ) : error ? (
          <p className="text-sm text-red-300">{error}</p>
        ) : (
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-white/85">
            {lyrics}
          </pre>
        )}
      </div>
    </div>
  );
}
