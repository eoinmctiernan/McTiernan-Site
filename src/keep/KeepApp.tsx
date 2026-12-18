import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PublishedProject } from '../lib/firebase';
import { createBackend, type AuthState, type Backend } from './backend';
import { DriveAuthError } from './drive';
import {
  ACTIVE_LIMIT,
  FOCUSES,
  STAGES,
  costRange,
  daysSince,
  isQuiet,
  slug,
  uid,
  type DriveFile,
  type InboxItem,
  type Notes,
  type Project,
  type Register,
} from './types';
import './keep.css';

type MediaEntry = { id: string; set: string; title: string; thumb: string };
type View = { name: 'board' | 'timeline' | 'gallery' } | { name: 'project'; id: string };

const EMPTY_NOTES: Notes = { tasks: [], journal: [] };

function parseHash(): View {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('p/')) return { name: 'project', id: decodeURIComponent(h.slice(2)) };
  if (h === 'timeline' || h === 'gallery') return { name: h };
  return { name: 'board' };
}

const fmtDate = (d: string | number | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/* ------------------------------------------------------------------ */

export default function KeepApp() {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });
  const [busy, setBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  useEffect(() => {
    let off = () => {};
    createBackend().then((b) => {
      setBackend(b);
      off = b.onAuth(setAuth);
    });
    return () => off();
  }, []);

  const signIn = useCallback(async () => {
    if (!backend) return;
    setBusy(true);
    setGateError(null);
    try {
      await backend.signIn();
    } catch (e) {
      setGateError(e instanceof Error ? e.message : 'Sign-in did not complete.');
    } finally {
      setBusy(false);
    }
  }, [backend]);

  const open = auth.status === 'owner';

  return (
    <div className="keep">
      <div className={`gate ${open ? 'is-open' : ''}`} aria-hidden={open}>
        <div className="gate__bars" />
        {!open && (
          <div className="gate__panel">
            <p className="label label--red">Private quarters</p>
            <h1>The Keep</h1>
            {(!backend || auth.status === 'loading') && <p>Raising the guard…</p>}
            {backend?.mode === 'unconfigured' && (
              <p>
                The Keep is built but not yet wired to Firebase. Add the project keys to <code>.env</code> and rebuild.
                {import.meta.env.DEV && (
                  <>
                    {' '}
                    Or look around the <a href="?demo">demo</a>.
                  </>
                )}
              </p>
            )}
            {backend && backend.mode !== 'unconfigured' && auth.status === 'signed-out' && (
              <>
                <p>Halt. Who goes there?</p>
                <button className="btn btn--red" onClick={signIn} disabled={busy}>
                  {busy ? 'Checking papers…' : backend.mode === 'demo' ? 'Enter the demo' : 'Sign in with Google'}
                </button>
              </>
            )}
            {auth.status === 'stranger' && (
              <>
                <p>
                  Signed in as {auth.user.email}, but this is not your keep. Nothing to see here.
                </p>
                <button className="btn" onClick={() => backend?.signOut()}>
                  Sign out
                </button>
              </>
            )}
            {gateError && <p className="keep-error">{gateError}</p>}
            <p className="gate__back">
              <a href="/">← Back to the house</a>
            </p>
          </div>
        )}
      </div>
      {open && backend && <Shell backend={backend} userName={auth.user.name} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Shell({ backend, userName }: { backend: Backend; userName: string }) {
  const [view, setView] = useState<View>(parseHash);
  const [register, setRegister] = useState<Register | null>(null);
  const [notes, setNotes] = useState<Record<string, Notes>>({});
  const [published, setPublished] = useState<Record<string, PublishedProject>>({});
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [needsDrive, setNeedsDrive] = useState(!backend.driveConnected());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onHash = () => setView(parseHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const fail = useCallback((e: unknown) => {
    if (e instanceof DriveAuthError) setNeedsDrive(true);
    else setError(e instanceof Error ? e.message : String(e));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    // Firestore and Drive are independent: one failing should not blank the other.
    await Promise.all([
      backend.allNotes().then(setNotes).catch(fail),
      backend.published().then(setPublished).catch(fail),
      backend.driveConnected()
        ? backend
            .loadRegister()
            .then(async (r) => {
              setRegister(r);
              setNeedsDrive(false);
              setInbox(await backend.readInbox());
            })
            .catch(fail)
        : Promise.resolve(setNeedsDrive(true)),
    ]);
    setLoading(false);
  }, [backend, fail]);

  useEffect(() => {
    load();
  }, [load]);

  const reconnect = async () => {
    try {
      await backend.signIn();
      await load();
    } catch (e) {
      fail(e);
    }
  };

  const saveNotes = useCallback(
    (id: string, next: Notes) => {
      setNotes((all) => ({ ...all, [id]: next }));
      backend.saveNotes(id, next).catch(fail);
    },
    [backend, fail],
  );

  const capture = async (text: string) => {
    const next = [...inbox, { id: uid(), text, capturedAt: new Date().toISOString() }];
    setInbox(next);
    try {
      await backend.writeInbox(next);
    } catch (e) {
      setInbox(inbox);
      throw e;
    }
  };
  const dropInbox = (id: string) => {
    const next = inbox.filter((i) => i.id !== id);
    setInbox(next);
    backend.writeInbox(next).catch(fail);
  };

  const projects = register?.projects ?? [];
  const current = view.name === 'project' ? projects.find((p) => slug(p.project) === view.id) : undefined;

  return (
    <div className="wrap keep-shell">
      <header className="keep-head">
        <div>
          <p className="label label--red">The Keep · {userName}</p>
          <h1>{current ? current.project : 'Everything in the works'}</h1>
        </div>
        <div className="keep-head__meta">
          {register && <span className="label">Register exported {fmtDate(register.exportedAt)}</span>}
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </button>
          <button className="btn" onClick={() => backend.signOut()}>
            Lower the gate
          </button>
        </div>
      </header>

      <nav className="keep-tabs" aria-label="Keep views">
        {(['board', 'timeline', 'gallery'] as const).map((t) => (
          <a key={t} href={`#/${t === 'board' ? '' : t}`} aria-current={view.name === t ? 'page' : undefined}>
            {t === 'gallery' ? 'Public gallery' : t}
          </a>
        ))}
      </nav>

      {backend.mode === 'demo' && <p className="keep-banner">Demo mode: made-up projects, saved only in this browser.</p>}
      {needsDrive && (
        <p className="keep-banner">
          Drive access lasts about an hour and has run out.{' '}
          <button className="linkish" onClick={reconnect}>
            Reconnect Drive
          </button>
        </p>
      )}
      {error && <p className="keep-banner keep-error">{error}</p>}

      <Capture onCapture={capture} inbox={inbox} onDrop={dropInbox} disabled={!register} />

      {view.name === 'board' && <Board projects={projects} notes={notes} published={published} loading={loading} />}
      {view.name === 'timeline' && <Timeline projects={projects} />}
      {view.name === 'gallery' && <GalleryAdmin backend={backend} onError={fail} />}
      {view.name === 'project' &&
        (current ? (
          <ProjectPage
            key={view.id}
            backend={backend}
            project={current}
            notes={notes[view.id] ?? EMPTY_NOTES}
            onNotes={(n) => saveNotes(view.id, n)}
            published={published[view.id]}
            onPublished={(p) =>
              setPublished((all) => {
                const next = { ...all };
                if (p) next[view.id] = p;
                else delete next[view.id];
                return next;
              })
            }
            onError={fail}
          />
        ) : (
          !loading && (
            <p>
              No project by that name in the register. <a href="#/">Back to the board</a>
            </p>
          )
        ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Capture({
  onCapture,
  inbox,
  onDrop,
  disabled,
}: {
  onCapture: (text: string) => Promise<void>;
  inbox: InboxItem[];
  onDrop: (id: string) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setState('saving');
    try {
      await onCapture(value);
      setText('');
      setState('saved');
    } catch {
      setState('failed');
    }
  };

  return (
    <section className="capture card">
      <form onSubmit={submit}>
        <label className="label" htmlFor="capture-box">
          New idea
        </label>
        <input
          id="capture-box"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setState('idle');
          }}
          placeholder="Jot it down before it escapes…"
          disabled={disabled}
          autoComplete="off"
        />
        <button className="btn btn--red" disabled={disabled || state === 'saving' || !text.trim()}>
          {state === 'saving' ? 'Saving…' : 'Capture'}
        </button>
      </form>
      {state === 'saved' && <p className="capture__status">In the inbox. The agent files it at Sunday’s check-in.</p>}
      {state === 'failed' && <p className="capture__status keep-error">Could not save to Drive. Your text is still in the box.</p>}
      {inbox.length > 0 && (
        <ul className="capture__list">
          {inbox.map((i) => (
            <li key={i.id}>
              <span>{i.text}</span>
              <span className="label">{fmtDate(i.capturedAt)}</span>
              <button className="linkish" onClick={() => onDrop(i.id)} aria-label={`Remove “${i.text}” from the inbox`}>
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function StageTrack({ stage }: { stage: string }) {
  const at = STAGES.indexOf(stage as (typeof STAGES)[number]);
  if (at < 0) return <span className="pill pill--parked">{stage}</span>;
  return (
    <ol className="track" aria-label={`Stage: ${stage}`}>
      {STAGES.map((s, i) => (
        <li key={s} className={i < at ? 'is-done' : i === at ? 'is-now' : ''}>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  );
}

function Board({
  projects,
  notes,
  published,
  loading,
}: {
  projects: Project[];
  notes: Record<string, Notes>;
  published: Record<string, PublishedProject>;
  loading: boolean;
}) {
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))].sort(), [projects]);
  const [category, setCategory] = useState<string>('All');
  const shown = category === 'All' ? projects : projects.filter((p) => p.category === category);

  if (!projects.length) return <p>{loading ? 'Fetching the register from Drive…' : 'No projects loaded yet.'}</p>;

  return (
    <>
      <div className="filters" role="group" aria-label="Filter by category">
        {['All', ...categories].map((c) => (
          <button key={c} className={`chip ${c === category ? 'is-on' : ''}`} onClick={() => setCategory(c)} aria-pressed={c === category}>
            {c}
          </button>
        ))}
      </div>
      <div className="board">
        {FOCUSES.map((focus) => {
          const list = shown.filter((p) => p.focus === focus);
          const total = projects.filter((p) => p.focus === focus).length;
          return (
            <section key={focus} className={`column column--${slug(focus)}`}>
              <header>
                <h2>{focus}</h2>
                <span className={`label ${focus === 'Active' && total > ACTIVE_LIMIT ? 'keep-error' : ''}`}>
                  {focus === 'Active' ? `${total} of ${ACTIVE_LIMIT}` : total}
                </span>
              </header>
              {list.length === 0 && <p className="column__empty">Nothing here.</p>}
              {list.map((p) => {
                const id = slug(p.project);
                const n = notes[id];
                const open = n?.tasks.filter((t) => !t.done).length ?? 0;
                const cost = costRange(p);
                return (
                  <a key={id} className="card pcard" href={`#/p/${encodeURIComponent(id)}`}>
                    <p className="pcard__top">
                      <span className="label label--red">{p.category}</span>
                      <span className={`pill pill--${slug(p.stage)}`}>{p.stage}</span>
                    </p>
                    <h3>{p.project}</h3>
                    {p.nextAction && p.nextAction !== 'None' && <p className="pcard__next">{p.nextAction}</p>}
                    <p className="pcard__meta">
                      {cost && <span>{cost}</span>}
                      {p.timeToFirstVersion && <span>{p.timeToFirstVersion}</span>}
                      {open > 0 && (
                        <span>
                          {open} task{open === 1 ? '' : 's'} open
                        </span>
                      )}
                      {published[id] && <span className="pcard__flag">Public</span>}
                      {isQuiet(p) && <span className="pcard__flag pcard__flag--quiet">Quiet {daysSince(p.lastUpdated)} days</span>}
                    </p>
                  </a>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Timeline({ projects }: { projects: Project[] }) {
  const order = (p: Project) => FOCUSES.indexOf(p.focus as (typeof FOCUSES)[number]) * 10 - STAGES.indexOf(p.stage as (typeof STAGES)[number]);
  const rows = [...projects].sort((a, b) => order(a) - order(b));
  if (!rows.length) return <p>No projects loaded yet.</p>;
  return (
    <div className="timeline card">
      {rows.map((p) => {
        const days = daysSince(p.lastUpdated);
        return (
          <a key={p.project} className="timeline__row" href={`#/p/${encodeURIComponent(slug(p.project))}`}>
            <span className="timeline__name">
              <strong>{p.project}</strong>
              <span className="label">{p.focus}</span>
            </span>
            <StageTrack stage={p.stage} />
            <span className={`label ${isQuiet(p) ? 'keep-error' : ''}`}>
              {days === null ? '—' : days === 0 ? 'Today' : `${days} day${days === 1 ? '' : 's'} ago`}
              {isQuiet(p) && ' · gone quiet'}
            </span>
          </a>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  // Firestore documents top out at 1 MB, so step the quality down until the cover is comfortably small.
  for (const q of [0.8, 0.65, 0.5, 0.35]) {
    const url = canvas.toDataURL('image/webp', q);
    if (url.length < 350_000) return url;
  }
  throw new Error('That image is too detailed to shrink enough. Try a smaller one.');
}

function ProjectPage({
  backend,
  project,
  notes,
  onNotes,
  published,
  onPublished,
  onError,
}: {
  backend: Backend;
  project: Project;
  notes: Notes;
  onNotes: (n: Notes) => void;
  published: PublishedProject | undefined;
  onPublished: (p: PublishedProject | null) => void;
  onError: (e: unknown) => void;
}) {
  const id = slug(project.project);
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [task, setTask] = useState('');
  const [entry, setEntry] = useState('');
  const [blurb, setBlurb] = useState(published?.vision ?? project.vision ?? '');
  const [cover, setCover] = useState<string | undefined>(published?.cover);
  const [pubBusy, setPubBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    if (!project.folder) return setFiles([]);
    backend
      .projectFiles(project.folder)
      .then((f) => alive && setFiles(f))
      .catch((e) => {
        if (alive) setFiles([]);
        onError(e);
      });
    return () => {
      alive = false;
    };
  }, [backend, project.folder, onError]);

  const groups = useMemo(() => {
    const map = new Map<string, DriveFile[]>();
    for (const f of files ?? []) map.set(f.group, [...(map.get(f.group) ?? []), f]);
    return [...map.entries()];
  }, [files]);

  const openFile = (f: DriveFile) => {
    if (f.mimeType !== 'text/html') return;
    const win = window.open('', '_blank'); // opened in the click, filled once the file arrives
    if (win) backend.openHtml(f, win).catch(onError);
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim()) return;
    onNotes({ ...notes, tasks: [...notes.tasks, { id: uid(), text: task.trim(), done: false }] });
    setTask('');
  };
  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.trim()) return;
    onNotes({ ...notes, journal: [{ id: uid(), at: Date.now(), text: entry.trim() }, ...notes.journal] });
    setEntry('');
  };

  const publish = async () => {
    setPubBusy(true);
    try {
      const doc: PublishedProject = {
        id,
        title: project.project,
        vision: blurb.trim(),
        stage: project.stage,
        category: project.category,
        publishedAt: published?.publishedAt ?? Date.now(),
        ...(cover ? { cover } : {}),
      };
      await backend.publish(doc);
      onPublished(doc);
    } catch (e) {
      onError(e);
    } finally {
      setPubBusy(false);
    }
  };
  const unpublish = async () => {
    setPubBusy(true);
    try {
      await backend.unpublish(id);
      onPublished(null);
    } catch (e) {
      onError(e);
    } finally {
      setPubBusy(false);
    }
  };

  const cost = costRange(project);
  const done = notes.tasks.filter((t) => t.done).length;

  return (
    <article className="project">
      <p>
        <a href="#/" className="label">
          ← Board
        </a>
      </p>

      <section className="card project__summary">
        <div className="project__pills">
          <span className="pill">{project.focus}</span>
          <span className="label label--red">{project.category}</span>
          {isQuiet(project) && <span className="pcard__flag pcard__flag--quiet">Quiet {daysSince(project.lastUpdated)} days</span>}
        </div>
        <StageTrack stage={project.stage} />
        {project.vision && <p className="project__vision">{project.vision}</p>}
        <dl>
          <div>
            <dt>Next action</dt>
            <dd>{project.nextAction ?? '—'}</dd>
          </div>
          <div>
            <dt>Cost</dt>
            <dd>{cost ?? 'Not costed'}</dd>
          </div>
          <div>
            <dt>Time to first version</dt>
            <dd>{project.timeToFirstVersion ?? '—'}</dd>
          </div>
          <div>
            <dt>Commercial potential</dt>
            <dd>{project.commercialPotential ?? '—'}</dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>{fmtDate(project.lastUpdated)}</dd>
          </div>
          <div>
            <dt>Concept pack</dt>
            <dd>
              {project.conceptPack?.url ? (
                <a href={project.conceptPack.url} target="_blank" rel="noopener">
                  {project.conceptPack.label}
                </a>
              ) : (
                (project.conceptPack?.label ?? 'None yet')
              )}
            </dd>
          </div>
        </dl>
      </section>

      <div className="project__cols">
        <section className="card project__panel">
          <h2>
            Tasks{' '}
            {notes.tasks.length > 0 && (
              <span className="label">
                {done} / {notes.tasks.length}
              </span>
            )}
          </h2>
          <ul className="tasks">
            {notes.tasks.map((t) => (
              <li key={t.id} className={t.done ? 'is-done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => onNotes({ ...notes, tasks: notes.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })}
                  />
                  <span>{t.text}</span>
                </label>
                <button className="linkish" onClick={() => onNotes({ ...notes, tasks: notes.tasks.filter((x) => x.id !== t.id) })} aria-label={`Delete task “${t.text}”`}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          <form className="inline-form" onSubmit={addTask}>
            <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add a task" aria-label="New task" />
            <button className="btn">Add</button>
          </form>
        </section>

        <section className="card project__panel">
          <h2>Journal</h2>
          <form className="stack-form" onSubmit={addEntry}>
            <textarea value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="What happened today?" rows={3} aria-label="New journal entry" />
            <button className="btn">Log it</button>
          </form>
          <ul className="journal">
            {notes.journal.map((j) => (
              <li key={j.id}>
                <span className="label">{fmtDate(j.at)}</span>
                <p>{j.text}</p>
                <button className="linkish" onClick={() => onNotes({ ...notes, journal: notes.journal.filter((x) => x.id !== j.id) })} aria-label="Delete this entry">
                  delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card project__panel">
        <h2>From Drive</h2>
        {files === null && <p>Looking in the project folder…</p>}
        {files?.length === 0 && <p className="column__empty">No files in “{project.folder}” yet. They appear once the concept pack is written.</p>}
        {groups.map(([group, list]) => (
          <div key={group} className="files">
            <h3>{group}</h3>
            <ul>
              {list.map((f) => (
                <li key={f.id}>
                  {f.mimeType === 'text/html' ? (
                    <button className="linkish" onClick={() => openFile(f)}>
                      {f.name}
                    </button>
                  ) : (
                    <a href={f.webViewLink} target="_blank" rel="noopener">
                      {f.name}
                    </a>
                  )}
                  <span className="label">{fmtDate(f.modifiedTime)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card project__panel publish">
        <h2>
          On the public site <span className={`pill ${published ? 'pill--done' : ''}`}>{published ? 'Published' : 'Private'}</span>
        </h2>
        <p className="column__empty">
          Publishing shows the title, stage, category, the line below and the cover on /projects. Nothing else leaves the Keep.
        </p>
        <label className="label" htmlFor="blurb">
          Public description
        </label>
        <textarea id="blurb" rows={3} value={blurb} onChange={(e) => setBlurb(e.target.value)} />
        <div className="publish__cover">
          {cover && <img src={cover} alt="Cover preview" />}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                setCover(await shrinkImage(file));
              } catch (err) {
                onError(err);
              }
            }}
          />
          <button className="btn" type="button" onClick={() => fileInput.current?.click()}>
            {cover ? 'Change cover' : 'Add a cover image'}
          </button>
          {cover && (
            <button className="linkish" type="button" onClick={() => setCover(undefined)}>
              remove cover
            </button>
          )}
        </div>
        <div className="publish__actions">
          <button className="btn btn--red" onClick={publish} disabled={pubBusy || !blurb.trim()}>
            {published ? 'Update public card' : 'Publish'}
          </button>
          {published && (
            <button className="btn" onClick={unpublish} disabled={pubBusy}>
              Unpublish
            </button>
          )}
        </div>
      </section>
    </article>
  );
}

/* ------------------------------------------------------------------ */

function GalleryAdmin({ backend, onError }: { backend: Backend; onError: (e: unknown) => void }) {
  const [media, setMedia] = useState<MediaEntry[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/media.json')
      .then((r) => r.json())
      .then(setMedia)
      .catch(onError);
    backend
      .hiddenMedia()
      .then((ids) => setHidden(new Set(ids)))
      .catch(onError);
  }, [backend, onError]);

  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setHidden(next);
    backend.setHiddenMedia([...next]).catch(onError);
  };

  const sets = useMemo(() => {
    const map = new Map<string, MediaEntry[]>();
    for (const m of media) map.set(m.set, [...(map.get(m.set) ?? []), m]);
    return [...map.entries()];
  }, [media]);

  return (
    <div className="gadmin">
      <p className="column__empty">Click a picture to hide it from, or return it to, the public pages. Changes are live straight away.</p>
      {sets.map(([set, list]) => (
        <section key={set}>
          <h2>
            {set.replace('photography/', 'Photography · ').replace('bw', 'black and white')}{' '}
            <span className="label">
              {list.filter((m) => !hidden.has(m.id)).length} of {list.length} showing
            </span>
          </h2>
          <div className="gadmin__grid">
            {list.map((m) => {
              const off = hidden.has(m.id);
              return (
                <button key={m.id} className={off ? 'is-off' : ''} onClick={() => toggle(m.id)} aria-pressed={!off} title={m.title}>
                  <img src={m.thumb} alt={m.title} loading="lazy" />
                  <span className="label">{off ? 'Hidden' : 'Showing'}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
