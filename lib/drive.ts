import { auth } from "@/auth";
import type { drive_v3 } from "googleapis";
import { google } from "googleapis";

export const ROOT_FOLDER_NAME = "Music Lyrics Manager";
export const META_FILE = "song.json";
export const LYRICS_FILE = "lyrics.txt";

export class AuthError extends Error {
  constructor(message = "No autenticado") {
    super(message);
    this.name = "AuthError";
  }
}

export async function getDriveClient(): Promise<drive_v3.Drive> {
  const session = await auth();
  if (!session?.accessToken) {
    throw new AuthError();
  }

  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ access_token: session.accessToken });
  return google.drive({ version: "v3", auth: oauth2 });
}

export async function getOrCreateRootFolder(
  drive: drive_v3.Drive,
): Promise<string> {
  const q = [
    `name='${ROOT_FOLDER_NAME}'`,
    "mimeType='application/vnd.google-apps.folder'",
    "trashed=false",
  ].join(" and ");

  const existing = await drive.files.list({
    q,
    fields: "files(id,name)",
    spaces: "drive",
    pageSize: 1,
  });

  const found = existing.data.files?.[0]?.id;
  if (found) return found;

  const created = await drive.files.create({
    requestBody: {
      name: ROOT_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    },
    fields: "id",
  });

  if (!created.data.id) {
    throw new Error("No se pudo crear la carpeta en Google Drive");
  }

  return created.data.id;
}

export async function listChildFolders(
  drive: drive_v3.Drive,
  parentId: string,
): Promise<drive_v3.Schema$File[]> {
  const res = await drive.files.list({
    q: `'${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: "files(id,name,modifiedTime)",
    pageSize: 200,
    orderBy: "name",
  });
  return res.data.files ?? [];
}

export async function listFolderFiles(
  drive: drive_v3.Drive,
  folderId: string,
): Promise<drive_v3.Schema$File[]> {
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed=false`,
    fields: "files(id,name,mimeType,size,modifiedTime)",
    pageSize: 20,
  });
  return res.data.files ?? [];
}

export async function downloadText(
  drive: drive_v3.Drive,
  fileId: string,
): Promise<string> {
  const res = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "text" },
  );
  return res.data as string;
}

export async function downloadBuffer(
  drive: drive_v3.Drive,
  fileId: string,
): Promise<Buffer> {
  const res = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "arraybuffer" },
  );
  return Buffer.from(res.data as ArrayBuffer);
}

export async function uploadBuffer(
  drive: drive_v3.Drive,
  opts: {
    name: string;
    mimeType: string;
    parentId: string;
    data: Buffer;
    existingFileId?: string;
  },
): Promise<string> {
  const body = opts.data;

  if (opts.existingFileId) {
    const updated = await drive.files.update({
      fileId: opts.existingFileId,
      media: { mimeType: opts.mimeType, body },
      fields: "id",
    });
    if (!updated.data.id) throw new Error(`No se pudo actualizar ${opts.name}`);
    return updated.data.id;
  }

  const created = await drive.files.create({
    requestBody: {
      name: opts.name,
      parents: [opts.parentId],
      mimeType: opts.mimeType,
    },
    media: { mimeType: opts.mimeType, body },
    fields: "id",
  });

  if (!created.data.id) throw new Error(`No se pudo subir ${opts.name}`);
  return created.data.id;
}

export async function createSubfolder(
  drive: drive_v3.Drive,
  parentId: string,
  name: string,
): Promise<string> {
  const created = await drive.files.create({
    requestBody: {
      name,
      parents: [parentId],
      mimeType: "application/vnd.google-apps.folder",
    },
    fields: "id",
  });
  if (!created.data.id) throw new Error("No se pudo crear la carpeta de la canción");
  return created.data.id;
}

export function findFileByName(
  files: drive_v3.Schema$File[],
  name: string,
): drive_v3.Schema$File | undefined {
  return files.find((f) => f.name === name);
}
