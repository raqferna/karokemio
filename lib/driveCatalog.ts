import type { Song, SongMeta } from "@/lib/types";
import type { drive_v3 } from "googleapis";
import {
  LYRICS_FILE,
  META_FILE,
  downloadText,
  findFileByName,
  getDriveClient,
  getOrCreateRootFolder,
  listChildFolders,
  listFolderFiles,
} from "@/lib/drive";

export async function loadCatalog(): Promise<{
  rootFolderId: string;
  rootFolderName: string;
  songs: Song[];
}> {
  const drive = await getDriveClient();
  const rootFolderId = await getOrCreateRootFolder(drive);
  const songFolders = await listChildFolders(drive, rootFolderId);
  const songs: Song[] = [];

  for (const folder of songFolders) {
    if (!folder.id || !folder.name) continue;
    const song = await parseSongFolder(drive, folder);
    if (song) songs.push(song);
  }

  songs.sort((a, b) => a.title.localeCompare(b.title, "es"));

  return {
    rootFolderId,
    rootFolderName: "Music Lyrics Manager",
    songs,
  };
}

async function parseSongFolder(
  drive: drive_v3.Drive,
  folder: drive_v3.Schema$File,
): Promise<Song | null> {
  if (!folder.id) return null;

  const files = await listFolderFiles(drive, folder.id);
  const metaFile = findFileByName(files, META_FILE);
  if (!metaFile?.id) return null;

  let meta: SongMeta;
  try {
    meta = JSON.parse(await downloadText(drive, metaFile.id)) as SongMeta;
  } catch {
    return null;
  }

  const lyricsFile = findFileByName(files, LYRICS_FILE);
  const audio = files.find(
    (f) => f.name?.startsWith("song.") && f.id && f.name !== META_FILE,
  );

  const modifiedAt = folder.modifiedTime
    ? new Date(folder.modifiedTime).getTime()
    : Date.now();

  return {
    id: meta.id || folder.name!,
    folderId: folder.id,
    title: meta.title || folder.name!,
    artist: meta.artist,
    audioFile: meta.audioFile || audio?.name || "song.mp3",
    size: Number(audio?.size ?? 0),
    modifiedAt,
    hasLyrics: Boolean(lyricsFile?.id),
  };
}

export async function getSongFolder(
  songId: string,
): Promise<{ drive: drive_v3.Drive; folderId: string; files: drive_v3.Schema$File[] }> {
  const drive = await getDriveClient();
  const rootFolderId = await getOrCreateRootFolder(drive);
  const songFolders = await listChildFolders(drive, rootFolderId);
  const folder = songFolders.find((f) => f.name === songId);
  if (!folder?.id) {
    throw new Error("Canción no encontrada");
  }
  const files = await listFolderFiles(drive, folder.id);
  return { drive, folderId: folder.id, files };
}
