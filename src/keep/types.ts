export const FOCUSES = ['Active', 'Next up', 'Backlog', 'Inbox', 'Closed'] as const;
export const STAGES = ['Idea', 'Concept', 'Plan', 'Build', 'Done'] as const;
export const ACTIVE_LIMIT = 3;
export const QUIET_DAYS = 30;

/** One row of the Project Register, as exported to register.json by the agent. */
export type Project = {
  project: string;
  focus: string;
  stage: string;
  category: string;
  nextAction: string | null;
  vision: string | null;
  costLow: number | null;
  costHigh: number | null;
  timeToFirstVersion: string | null;
  commercialPotential: string | null;
  lastUpdated: string | null;
  conceptPack: { label: string; url?: string } | null;
  folder: string | null;
};

export type Register = {
  exportedAt: string;
  source?: string;
  projects: Project[];
};

export type DriveFile = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  group: string;
};

export type Task = { id: string; text: string; done: boolean };
export type JournalEntry = { id: string; at: number; text: string };
export type Notes = { tasks: Task[]; journal: JournalEntry[] };

export type InboxItem = { id: string; text: string; capturedAt: string; filed?: boolean };

export type User = { name: string; email: string };

export const slug = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const uid = () => Math.random().toString(36).slice(2, 10);

export function daysSince(date: string | null): number | null {
  if (!date) return null;
  const t = Date.parse(date);
  return Number.isNaN(t) ? null : Math.floor((Date.now() - t) / 86_400_000);
}

export function isQuiet(p: Project): boolean {
  const d = daysSince(p.lastUpdated);
  return p.focus !== 'Closed' && d !== null && d >= QUIET_DAYS;
}

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
export function costRange(p: Project): string | null {
  if (p.costLow == null && p.costHigh == null) return null;
  if (p.costLow != null && p.costHigh != null) return `${euro.format(p.costLow)} – ${euro.format(p.costHigh)}`;
  return euro.format((p.costLow ?? p.costHigh)!);
}
