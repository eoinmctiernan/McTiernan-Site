import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

export type MediaItem = {
  /** Stable id, e.g. "photography/bw/000008". Used by the Keep to hide a photo. */
  id: string;
  set: string;
  title: string;
  thumb: string;
  full: string;
  width: number;
  height: number;
};

const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/media/**/*.{jpg,JPG,jpeg,JPEG,png,PNG,webp}',
  { eager: true },
);

function titleFrom(name: string): string {
  const clean = name.replace(/[-_]+/g, ' ').trim();
  // Film scans are just frame numbers: show them as "Frame 08".
  if (/^(photo)?\d+( \d+a)?$/i.test(clean)) {
    const n = clean.match(/\d+/)?.[0] ?? clean;
    return `Frame ${String(Number(n)).padStart(2, '0')}`;
  }
  return clean;
}

async function build(set: string): Promise<MediaItem[]> {
  const prefix = `../assets/media/${set}/`;
  const entries = Object.entries(files)
    .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));

  return Promise.all(
    entries.map(async ([path, mod]) => {
      const src = mod.default;
      const name = path.slice(prefix.length).replace(/\.[^.]+$/, '');
      const [thumb, full] = await Promise.all([
        getImage({ src, width: Math.min(900, src.width), format: 'webp', quality: 72 }),
        getImage({ src, width: Math.min(1800, src.width), format: "webp", quality: 76 }),
      ]);
      return {
        id: `${set}/${name}`,
        set,
        title: titleFrom(name),
        thumb: thumb.src,
        full: full.src,
        width: src.width,
        height: src.height,
      };
    }),
  );
}

const cache = new Map<string, Promise<MediaItem[]>>();

export function mediaSet(set: string): Promise<MediaItem[]> {
  if (!cache.has(set)) cache.set(set, build(set));
  return cache.get(set)!;
}

export const MEDIA_SETS = ['woodwork', 'restorations', 'photography/bw', 'photography/colour'] as const;

export async function allMedia(): Promise<MediaItem[]> {
  const sets = await Promise.all(MEDIA_SETS.map((s) => mediaSet(s)));
  return sets.flat();
}
