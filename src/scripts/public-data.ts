// What the public pages read from Firestore: projects published from the Keep and the list of hidden photos.
// Uses the "lite" SDK to keep the public pages small. Does nothing until Firebase is configured.
import { firebaseConfig, firebaseReady, type PublishedProject } from '../lib/firebase';

async function db() {
  const [{ initializeApp, getApps }, lite] = await Promise.all([
    import('firebase/app'),
    import('firebase/firestore/lite'),
  ]);
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  return { lite, store: lite.getFirestore(app) };
}

export async function publishedProjects(): Promise<PublishedProject[]> {
  if (!firebaseReady) return [];
  try {
    const { lite, store } = await db();
    const snap = await lite.getDocs(lite.collection(store, 'published'));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PublishedProject, 'id'>) }))
      .sort((a, b) => b.publishedAt - a.publishedAt);
  } catch {
    return [];
  }
}

export async function hiddenMedia(): Promise<string[]> {
  if (!firebaseReady) return [];
  try {
    const { lite, store } = await db();
    const snap = await lite.getDoc(lite.doc(store, 'site', 'gallery'));
    return (snap.data()?.hidden as string[] | undefined) ?? [];
  } catch {
    return [];
  }
}

/** Hide any gallery item the owner has switched off in the Keep. */
export async function applyHiddenMedia() {
  const hidden = new Set(await hiddenMedia());
  if (!hidden.size) return;
  document.querySelectorAll<HTMLElement>('[data-media-id]').forEach((el) => {
    if (hidden.has(el.dataset.mediaId!)) el.hidden = true;
  });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Fill a container with cards for the published projects. Returns how many were drawn. */
export async function renderPublished(target: HTMLElement, limit?: number): Promise<number> {
  const all = await publishedProjects();
  const list = limit ? all.slice(0, limit) : all;
  target.innerHTML = list
    .map(
      (p) => `
      <article class="card project-card" data-tilt="4">
        ${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy" />` : ''}
        <div class="project-card__body">
          <p class="label label--red">${esc(p.category)} · ${esc(p.stage)}</p>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.vision)}</p>
        </div>
      </article>`,
    )
    .join('');
  return list.length;
}
