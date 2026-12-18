// The playful layer: lever switches, cursor ring, card tilt, embers, runaway Contact and the lightbox.
// Everything here is optional decoration. It is skipped for touch devices and reduced-motion where it would annoy.

const root = document.documentElement;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const prefs = {
  get(key: string, fallback: boolean): boolean {
    const v = localStorage.getItem(`house:${key}`);
    return v === null ? fallback : v === '1';
  },
  set(key: string, on: boolean) {
    localStorage.setItem(`house:${key}`, on ? '1' : '0');
  },
};

/* ---------- lever switches ---------- */

function applyMischief(on: boolean) {
  root.classList.toggle('mischief', on);
  root.classList.toggle('has-cursor', on && finePointer && !reducedMotion);
}

function applyEmbers(on: boolean) {
  const host = document.getElementById('embers');
  if (!host) return;
  host.replaceChildren();
  if (!on || reducedMotion) return;
  for (let i = 0; i < 18; i++) {
    const dot = document.createElement('span');
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 100}%`;
    dot.style.animationDelay = `${-Math.random() * 16}s`;
    dot.style.animationDuration = `${12 + Math.random() * 12}s`;
    dot.style.scale = `${0.6 + Math.random()}`;
    host.append(dot);
  }
}

function initSwitches() {
  const wire = (id: string, initial: boolean, apply: (on: boolean) => void, key: string) => {
    const input = document.getElementById(id) as HTMLInputElement | null;
    apply(initial);
    if (!input) return;
    input.checked = initial;
    input.addEventListener('change', () => {
      prefs.set(key, input.checked);
      apply(input.checked);
    });
  };
  wire('switch-dark', root.classList.contains('dark'), (on) => root.classList.toggle('dark', on), 'dark');
  wire('switch-embers', prefs.get('embers', true), applyEmbers, 'embers');
  wire('switch-mischief', prefs.get('mischief', true), applyMischief, 'mischief');
}

/* ---------- cursor ring ---------- */

function initCursor() {
  if (!finePointer || reducedMotion) return;
  const dot = document.querySelector<HTMLElement>('.cursor-dot');
  const ring = document.querySelector<HTMLElement>('.cursor-ring');
  if (!dot || !ring) return;
  addEventListener('mousemove', (e) => {
    dot.style.translate = `${e.clientX}px ${e.clientY}px`;
    ring.animate({ translate: `${e.clientX}px ${e.clientY}px` }, { duration: 280, fill: 'forwards' });
  });
  document.addEventListener('mouseover', (e) => {
    const hit = (e.target as Element).closest?.('a, button, label, [data-full]');
    ring.classList.toggle('is-hover', Boolean(hit));
  });
}

/* ---------- tilt ---------- */

function initTilt() {
  if (!finePointer || reducedMotion) return;
  document.addEventListener('mousemove', (e) => {
    const card = (e.target as Element).closest?.<HTMLElement>('[data-tilt]');
    document.querySelectorAll<HTMLElement>('[data-tilt].is-tilted').forEach((el) => {
      if (el !== card) {
        el.style.transform = '';
        el.classList.remove('is-tilted');
      }
    });
    if (!card || !root.classList.contains('mischief')) return;
    const max = Number(card.dataset.tilt) || 5;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
    card.classList.add('is-tilted');
  });
}

/* ---------- runaway Contact ---------- */

function initRunaway() {
  const btn = document.getElementById('runaway');
  if (!btn || !finePointer || reducedMotion) return;
  const dock = btn.parentElement!;
  const needed = 6;
  let dodges = 0;
  let lastHop = 0;
  let caught = false;

  const hop = (px: number, py: number) => {
    const w = btn.offsetWidth;
    const h = btn.offsetHeight;
    const pad = 24;
    let x = 0;
    let y = 0;
    // pick a spot well away from the pointer
    for (let i = 0; i < 12; i++) {
      x = pad + Math.random() * (innerWidth - w - pad * 2);
      y = 90 + Math.random() * (innerHeight - h - 90 - pad);
      if (Math.hypot(x + w / 2 - px, y + h / 2 - py) > 260) break;
    }
    btn.classList.add('is-loose');
    btn.style.left = `${x}px`;
    btn.style.top = `${y}px`;
  };

  const settle = () => {
    caught = true;
    btn.classList.remove('is-loose');
    btn.classList.add('is-caught');
    btn.style.left = '';
    btn.style.top = '';
    btn.textContent = 'Fine, you caught me';
    dock.append(btn);
  };

  document.addEventListener('mousemove', (e) => {
    if (caught || !root.classList.contains('mischief')) return;
    const r = btn.getBoundingClientRect();
    const near = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 110;
    const now = performance.now();
    if (!near || now - lastHop < 420) return;
    lastHop = now;
    dodges += 1;
    if (dodges > needed) settle();
    else hop(e.clientX, e.clientY);
  });
}

/* ---------- lightbox ---------- */

function initLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>('dialog.lightbox');
  if (!dialog) return;
  const img = dialog.querySelector('img')!;
  const cap = dialog.querySelector<HTMLElement>('[data-cap]')!;
  let items: HTMLElement[] = [];
  let index = 0;

  const show = (i: number) => {
    index = (i + items.length) % items.length;
    const el = items[index];
    img.src = el.dataset.full!;
    img.alt = el.dataset.title ?? '';
    cap.textContent = `${el.dataset.title ?? ''}  ·  ${index + 1} / ${items.length}`;
  };

  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest?.<HTMLElement>('[data-full]');
    if (!el) return;
    const group = el.closest('[data-gallery]') ?? document;
    items = [...group.querySelectorAll<HTMLElement>('[data-full]')].filter((x) => !x.hidden);
    show(items.indexOf(el));
    dialog.showModal();
  });
  dialog.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === dialog || t.dataset.close !== undefined) dialog.close();
    if (t.dataset.step) show(index + Number(t.dataset.step));
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
}

initSwitches();
initCursor();
initTilt();
initRunaway();
initLightbox();
