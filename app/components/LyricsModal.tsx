"use client";

import { useCallback, useEffect, useState } from "react";
import type { LyricSearchResult, Song } from "@/lib/types";
import { Search, X } from "./icons";

type Props = {
  song: Song;
  onClose: () => void;
  onSaved: () => void;
};

type Mode = "search" | "text";

function formatDuration(seconds?: number) {
  if (!seconds) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function LyricsModal({ song, onClose, onSaved }: Props) {
  const [mode, setMode] = useState<Mode>("search");
  const [searchQuery, setSearchQuery] = useState(song.title);
  const [results, setResults] = useState<LyricSearchResult[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const runSearch = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearched(false);
      return;
    }
    setSearching(true);
    setError(null);
    setSelectedId(null);
    setText("");
    try {
      const res = await fetch(`/api/lyrics/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setResults(data.results ?? []);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setResults([]);
      setSearched(true);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (mode === "search") void runSearch(song.title);
  }, [mode, song.title, runSearch]);

  async function selectResult(result: LyricSearchResult) {
    if (!result.hasFullLyrics) {
      setError("Este resultado no tiene letra disponible.");
      return;
    }
    setSelectedId(result.id);
    setLoadingPreview(true);
    setError(null);
    try {
      const res = await fetch(`/api/lyrics/search?id=${result.id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setText(data.lyrics ?? "");
    } catch (err) {
      setSelectedId(null);
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/songs/${encodeURIComponent(song.id)}/lyrics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lyrics: text }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? `HTTP ${res.status}`);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  const canSubmit =
    !loading &&
    !loadingPreview &&
    text.trim().length > 0 &&
    (mode === "text" || selectedId !== null);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-strong flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Añadir letra · {song.title}
            </h2>
            <p className="text-xs text-white/50">
              Se guardará como <code className="rounded bg-white/10 px-1">lyrics.txt</code> en Drive
            </p>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-4 flex gap-2 rounded-full border border-white/10 bg-white/5 p-1 text-sm">
            <button
              onClick={() => setMode("search")}
              className={`grow rounded-full px-3 py-1.5 ${mode === "search" ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white" : "text-white/70"}`}
            >
              Buscar en internet
            </button>
            <button
              onClick={() => setMode("text")}
              className={`grow rounded-full px-3 py-1.5 ${mode === "text" ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white" : "text-white/70"}`}
            >
              Pegar texto
            </button>
          </div>

          {mode === "search" ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative min-w-0 grow">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void runSearch(searchQuery);
                    }}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-sm text-white outline-none"
                  />
                </div>
                <button
                  onClick={() => void runSearch(searchQuery)}
                  disabled={searching}
                  className="shrink-0 rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {searching ? "…" : "Buscar"}
                </button>
              </div>

              {results.length > 0 ? (
                <ul className="scroll-fancy max-h-48 space-y-2 overflow-y-auto">
                  {results.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => void selectResult(r)}
                        disabled={!r.hasFullLyrics || loadingPreview}
                        className={`w-full rounded-2xl border p-3 text-left text-sm ${
                          selectedId === r.id
                            ? "border-violet-400/40 bg-violet-400/10"
                            : "border-white/5 bg-white/[0.02] hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="font-medium text-white/90">{r.title}</div>
                        <div className="text-xs text-violet-200/80">{r.artist}</div>
                        <p className="mt-1 line-clamp-2 text-xs text-white/50">{r.snippet}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : searched && !searching ? (
                <p className="text-sm text-white/50">Sin resultados.</p>
              ) : null}

              {text ? (
                <textarea
                  readOnly
                  value={text}
                  className="scroll-fancy h-36 w-full resize-none rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white/80"
                />
              ) : null}
            </div>
          ) : (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Pega la letra de "${song.title}"…`}
              className="scroll-fancy h-72 w-full resize-none rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white outline-none"
            />
          )}

          {error ? (
            <div className="mt-3 rounded-2xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-white/10 px-5 py-3">
          <button onClick={onClose} className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/80">
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={!canSubmit}
            className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-5 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Guardando…" : "Guardar en Drive"}
          </button>
        </footer>
      </div>
    </div>
  );
}
