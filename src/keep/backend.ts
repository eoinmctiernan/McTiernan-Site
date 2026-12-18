// One interface, two implementations: the live one (Firebase + Drive) and a local demo for development.
import { firebaseConfig, firebaseReady, type PublishedProject } from '../lib/firebase';
import * as drive from './drive';
import { demoFiles, demoRegister } from './demo';
import type { DriveFile, InboxItem, Notes, Register, User } from './types';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'stranger'; user: User }
  | { status: 'owner'; user: User };

export interface Backend {
  mode: 'live' | 'demo' | 'unconfigured';
  onAuth(cb: (state: AuthState) => void): () => void;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  driveConnected(): boolean;
  loadRegister(): Promise<Register>;
  projectFiles(folder: string): Promise<DriveFile[]>;
  openHtml(file: DriveFile, win: Window): Promise<void>;
  readInbox(): Promise<InboxItem[]>;
  writeInbox(items: InboxItem[]): Promise<void>;
  allNotes(): Promise<Record<string, Notes>>;
  saveNotes(id: string, notes: Notes): Promise<void>;
  published(): Promise<Record<string, PublishedProject>>;
  publish(p: PublishedProject): Promise<void>;
  unpublish(id: string): Promise<void>;
  hiddenMedia(): Promise<string[]>;
  setHiddenMedia(ids: string[]): Promise<void>;
}

/* ---------------- live ---------------- */

async function live(): Promise<Backend> {
  const [{ initializeApp, getApps }, auth, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);

  const provider = new auth.GoogleAuthProvider();
  drive.DRIVE_SCOPES.forEach((s) => provider.addScope(s));

  // Ownership is decided by firestore.rules, not by the browser: if a private read is refused, this is a stranger.
  const isOwner = async () => {
    try {
      await fs.getDoc(fs.doc(db, 'notes', '_probe'));
      return true;
    } catch {
      return false;
    }
  };

  return {
    mode: 'live',
    onAuth(cb) {
      return auth.onAuthStateChanged(a, async (u) => {
        if (!u) return cb({ status: 'signed-out' });
        const user = { name: u.displayName ?? 'You', email: u.email ?? '' };
        cb({ status: (await isOwner()) ? 'owner' : 'stranger', user });
      });
    },
    async signIn() {
      const result = await auth.signInWithPopup(a, provider);
      const token = auth.GoogleAuthProvider.credentialFromResult(result)?.accessToken;
      if (token) drive.saveToken(token);
    },
    async signOut() {
      drive.clearToken();
      await auth.signOut(a);
    },
    driveConnected: drive.hasToken,
    loadRegister: drive.loadRegister,
    projectFiles: drive.projectFiles,
    openHtml: drive.openHtml,
    readInbox: drive.readInbox,
    writeInbox: drive.writeInbox,
    async allNotes() {
      const snap = await fs.getDocs(fs.collection(db, 'notes'));
      return Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as Notes]));
    },
    async saveNotes(id, notes) {
      await fs.setDoc(fs.doc(db, 'notes', id), notes);
    },
    async published() {
      const snap = await fs.getDocs(fs.collection(db, 'published'));
      return Object.fromEntries(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() } as PublishedProject]));
    },
    async publish(p) {
      const { id, ...data } = p;
      await fs.setDoc(fs.doc(db, 'published', id), data);
    },
    async unpublish(id) {
      await fs.deleteDoc(fs.doc(db, 'published', id));
    },
    async hiddenMedia() {
      const snap = await fs.getDoc(fs.doc(db, 'site', 'gallery'));
      return (snap.data()?.hidden as string[] | undefined) ?? [];
    },
    async setHiddenMedia(ids) {
      await fs.setDoc(fs.doc(db, 'site', 'gallery'), { hidden: ids });
    },
  };
}

/* ---------------- demo ---------------- */

function demo(): Backend {
  const read = <T,>(key: string, fallback: T): T => {
    try {
      return JSON.parse(localStorage.getItem(`keep-demo:${key}`) ?? 'null') ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key: string, value: unknown) => localStorage.setItem(`keep-demo:${key}`, JSON.stringify(value));
  let listener: ((s: AuthState) => void) | null = null;
  const user = { name: 'Demo', email: 'demo@example.com' };

  return {
    mode: 'demo',
    onAuth(cb) {
      listener = cb;
      cb({ status: 'signed-out' });
      return () => (listener = null);
    },
    async signIn() {
      listener?.({ status: 'owner', user });
    },
    async signOut() {
      listener?.({ status: 'signed-out' });
    },
    driveConnected: () => true,
    loadRegister: async () => demoRegister,
    projectFiles: async (folder) => (folder === 'The Garden Gate' ? demoFiles : []),
    async openHtml(_file, win) {
      win.document.write('<p style="font-family:sans-serif">Demo mode: the real Keep opens the file from Drive here.</p>');
    },
    readInbox: async () => read<InboxItem[]>('inbox', []),
    writeInbox: async (items) => write('inbox', items),
    allNotes: async () => read<Record<string, Notes>>('notes', {}),
    async saveNotes(id, notes) {
      write('notes', { ...read<Record<string, Notes>>('notes', {}), [id]: notes });
    },
    published: async () => read<Record<string, PublishedProject>>('published', {}),
    async publish(p) {
      write('published', { ...read<Record<string, PublishedProject>>('published', {}), [p.id]: p });
    },
    async unpublish(id) {
      const all = read<Record<string, PublishedProject>>('published', {});
      delete all[id];
      write('published', all);
    },
    hiddenMedia: async () => read<string[]>('hidden', []),
    setHiddenMedia: async (ids) => write('hidden', ids),
  };
}

export async function createBackend(): Promise<Backend> {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) return demo();
  if (!firebaseReady) return { ...demo(), mode: 'unconfigured' };
  return live();
}
