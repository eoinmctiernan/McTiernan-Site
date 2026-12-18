// Google Drive, straight from the browser with the token Google hands back at sign-in.
// Reads need drive.readonly. Writes only ever touch "Site Inbox.json", which this app creates (drive.file).
import type { DriveFile, InboxItem, Register } from './types';

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_KEY = 'keep:drive-token';
const REGISTER_NAME = 'register.json';
const INBOX_NAME = 'Site Inbox.json';
const FOLDER = 'application/vnd.google-apps.folder';

export class DriveAuthError extends Error {
  constructor() {
    super('Drive access has expired. Reconnect Drive to carry on.');
  }
}

export function saveToken(token: string, lifetimeSeconds = 3500) {
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token, exp: Date.now() + lifetimeSeconds * 1000 }));
}
export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}
export function hasToken(): boolean {
  return getToken() !== null;
}
function getToken(): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null');
    return saved && saved.exp > Date.now() ? (saved.token as string) : null;
  } catch {
    return null;
  }
}

async function call(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  if (!token) throw new DriveAuthError();
  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  if (res.status === 401) {
    clearToken();
    throw new DriveAuthError();
  }
  if (!res.ok) throw new Error(`Drive said ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

type RawFile = { id: string; name: string; mimeType: string; modifiedTime?: string; webViewLink?: string; parents?: string[] };

async function list(q: string): Promise<RawFile[]> {
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink,parents)',
    pageSize: '200',
    orderBy: 'modifiedTime desc',
  });
  const res = await call(`${API}/files?${params}`);
  return ((await res.json()) as { files: RawFile[] }).files;
}

const quote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const children = (folderId: string) => list(`${quote(folderId)} in parents and trashed = false`);

let ideasFolder: string | null = null;
let projectFolders: Map<string, string> | null = null;

/** Find register.json; the folder it sits in is the ideas root ("04 Ideas"). */
export async function loadRegister(): Promise<Register> {
  const hits = await list(`name = ${quote(REGISTER_NAME)} and trashed = false`);
  if (!hits.length) {
    throw new Error('No register.json found in Drive yet. Ask the agent to export the Project Register.');
  }
  ideasFolder = hits[0].parents?.[0] ?? null;
  projectFolders = null;
  const res = await call(`${API}/files/${hits[0].id}?alt=media`);
  return (await res.json()) as Register;
}

async function folderFor(name: string): Promise<string | null> {
  if (!ideasFolder) return null;
  if (!projectFolders) {
    const kids = await children(ideasFolder);
    projectFolders = new Map(kids.filter((k) => k.mimeType === FOLDER).map((k) => [k.name.toLowerCase(), k.id]));
  }
  return projectFolders.get(name.toLowerCase()) ?? null;
}

/** Everything in a project's folder, plus one level down (Visuals, Plan, References…). */
export async function projectFiles(folderName: string): Promise<DriveFile[]> {
  const id = await folderFor(folderName);
  if (!id) return [];
  const top = await children(id);
  const out: DriveFile[] = top.filter((f) => f.mimeType !== FOLDER).map((f) => ({ ...f, group: 'Project folder' }));
  const subs = top.filter((f) => f.mimeType === FOLDER && !f.name.startsWith('_'));
  const nested = await Promise.all(subs.map((s) => children(s.id)));
  subs.forEach((s, i) => {
    for (const f of nested[i]) if (f.mimeType !== FOLDER) out.push({ ...f, group: s.name });
  });
  return out;
}

/** HTML files (3D models, moodboards) do not render in Drive, so fetch them and open as a page. */
export async function openHtml(file: DriveFile, win: Window) {
  const res = await call(`${API}/files/${file.id}?alt=media`);
  const blob = new Blob([await res.text()], { type: 'text/html' });
  win.location.href = URL.createObjectURL(blob);
}

/* ----- Site Inbox.json ----- */

type InboxFile = { note: string; items: InboxItem[] };
const INBOX_NOTE =
  'Ideas captured on mctiernan site. The agent files each one as an Inbox row in the Project Register at the Sunday check-in.';

async function findInbox(): Promise<string | null> {
  if (!ideasFolder) return null;
  const hits = await list(`name = ${quote(INBOX_NAME)} and ${quote(ideasFolder)} in parents and trashed = false`);
  return hits[0]?.id ?? null;
}

export async function readInbox(): Promise<InboxItem[]> {
  const id = await findInbox();
  if (!id) return [];
  const res = await call(`${API}/files/${id}?alt=media`);
  return ((await res.json()) as InboxFile).items ?? [];
}

export async function writeInbox(items: InboxItem[]): Promise<void> {
  if (!ideasFolder) throw new Error('Load the register first.');
  const body = JSON.stringify({ note: INBOX_NOTE, items } satisfies InboxFile, null, 2);
  const id = await findInbox();
  if (id) {
    await call(`${UPLOAD}/files/${id}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return;
  }
  const boundary = `keep${Date.now()}`;
  const meta = JSON.stringify({ name: INBOX_NAME, parents: [ideasFolder], mimeType: 'application/json' });
  await call(`${UPLOAD}/files?uploadType=multipart`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`,
  });
}
