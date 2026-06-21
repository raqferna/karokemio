export type SongMeta = {
  id: string;
  title: string;
  artist?: string;
  audioFile: string;
  createdAt: string;
  updatedAt: string;
};

export type Song = {
  id: string;
  folderId: string;
  title: string;
  artist?: string;
  audioFile: string;
  size: number;
  modifiedAt: number;
  hasLyrics: boolean;
};

export type LyricSearchResult = {
  id: number;
  title: string;
  artist: string;
  album?: string;
  duration?: number;
  snippet: string;
  hasFullLyrics: boolean;
  source: "lrclib";
};
