// Shared UI components.
import {
  html, useState, useEffect, useRef, store, setStore, closeModal, cls, env, onRoot, pickFile, uploadImage, toastError, focusEl
} from './lib.js';
import { ICONS } from './icons.js';

export function Icon({ name, size = 20, class: klass = '', stroke = 2, fill = 'none', title }) {
  return html`<svg class=${cls('icon', klass)} width=${size} height=${size} viewBox="0 0 24 24" fill=${fill}
    stroke="currentColor" stroke-width=${stroke} stroke-linecap="round" stroke-linejoin="round"
    aria-hidden=${title ? undefined : 'true'} role=${title ? 'img' : undefined}
    dangerouslySetInnerHTML=${{ __html: (title ? `<title>${title}</title>` : '') + (ICONS[name] || '') }}></svg>`;
}

// ------------------------------------------------------------------ media
// In the notebook the browser cannot load /media/... directly, so images are fetched over the
// bridge once and shown from a blob: URL.
const mediaCache = new Map();
function needsBridge(src) {
  return env.embedded && typeof src === 'string' && (src.startsWith('/media/') || src.startsWith('/api/'));
}
export function useMediaUrl(src) {
  const [url, setUrl] = useState(() => (needsBridge(src) ? mediaCache.get(src) || '' : src || ''));
  useEffect(() => {
    if (!needsBridge(src)) { setUrl(src || ''); return undefined; }
    const hit = mediaCache.get(src);
    if (hit) { setUrl(hit); return undefined; }
    let alive = true;
    setUrl('');
    env.fetch(src, { method: 'GET' })
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (!b) return;
        const u = URL.createObjectURL(b);
        mediaCache.set(src, u);
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [src]);
  return url;
}

const PALETTE = [
  ['#f97316', '#9f1239'], ['#6366f1', '#1e1b4b'], ['#14b8a6', '#134e4a'], ['#e11d48', '#4c0519'],
  ['#a855f7', '#3b0764'], ['#0ea5e9', '#0c4a6e'], ['#f59e0b', '#78350f'], ['#22c55e', '#14532d'],
  ['#ec4899', '#500724'], ['#64748b', '#0f172a'],
];

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ src, name = '', size = 40, class: klass = '', round = true, height }) {
  const w = size;
  const hgt = height || size;
  const style = `width:${w}px;height:${hgt}px;font-size:${Math.round(Math.min(w, hgt) * 0.45)}px`;
  const shape = round ? 'avatar round' : 'avatar';
  const url = useMediaUrl(src && !src.startsWith('gen:') ? src : '');
  if (src && src.startsWith('gen:')) {
    const [, emoji, c1, c2] = src.split(':');
    return html`<div class=${cls(shape, 'gen', klass)} style=${`${style};background:linear-gradient(135deg,${c1 || '#888'},${c2 || '#222'})`}
      role="img" aria-label=${name}><span>${emoji}</span></div>`;
  }
  if (src) {
    return url
      ? html`<img class=${cls(shape, klass)} style=${style} src=${url} alt=${name} loading="lazy" draggable="false" />`
      : html`<div class=${cls(shape, 'loading', klass)} style=${style} role="img" aria-label=${name}></div>`;
  }
  const [c1, c2] = PALETTE[hash(name || '?') % PALETTE.length];
  const initials = (name || '?').trim().split(/\s+/).slice(0, 2).map((w2) => w2[0]).join('').toUpperCase();
  return html`<div class=${cls(shape, 'gen', klass)} style=${`${style};background:linear-gradient(135deg,${c1},${c2})`}
    role="img" aria-label=${name}><span class="initials">${initials}</span></div>`;
}

export function Spinner({ size = 18 }) {
  return html`<span class="spinner" style=${`width:${size}px;height:${size}px`} role="status" aria-label="Loading"></span>`;
}

export function TypingDots() {
  return html`<span class="typing" role="status" aria-label="Typing"><i></i><i></i><i></i></span>`;
}

export function Toggle({ checked, onChange, label, hint, disabled }) {
  return html`<label class=${cls('toggle-row', disabled && 'disabled')}>
    <span class="toggle-text"><span class="toggle-label">${label}</span>${hint && html`<span class="hint">${hint}</span>`}</span>
    <button type="button" role="switch" aria-checked=${checked ? 'true' : 'false'} aria-label=${label} class=${cls('switch', checked && 'on')}
      disabled=${disabled} onClick=${() => onChange(!checked)}><span></span></button>
  </label>`;
}

/** Text input / textarea with a label, hint and live character counter. */
export function Field({ label, hint, value, onInput, max, multiline = false, rows = 3, placeholder = '', required,
  autoFocus, class: klass = '', counter = true, mono = false, inputRef, toolbar }) {
  const ownRef = useRef();
  const ref = inputRef || ownRef;
  useEffect(() => { if (autoFocus && ref.current) focusEl(ref.current); }, []);
  const len = (value || '').length;
  const over = max && len > max;
  const common = {
    ref, value: value || '', placeholder, maxLength: max || undefined, class: cls('input', mono && 'mono'),
    onInput: (e) => onInput(e.target.value), 'aria-label': label,
  };
  return html`<label class=${cls('field', klass)}>
    <span class="field-head">
      <span class="field-label">${label}${required && html`<span class="req" aria-hidden="true"> *</span>`}</span>
      ${counter && max ? html`<span class=${cls('counter', over && 'over')}>${len.toLocaleString()}/${max.toLocaleString()}</span>` : null}
    </span>
    ${toolbar}
    ${multiline ? html`<textarea ...${common} rows=${rows}></textarea>` : html`<input type="text" ...${common} />`}
    ${hint && html`<span class="hint">${hint}</span>`}
  </label>`;
}

export function Slider({ label, value, min, max, step, onChange, hint, format = (v) => v }) {
  return html`<label class="field slider-field">
    <span class="field-head"><span class="field-label">${label}</span><span class="counter">${format(value)}</span></span>
    <input type="range" min=${min} max=${max} step=${step} value=${value} aria-label=${label} onInput=${(e) => onChange(parseFloat(e.target.value))} />
    ${hint && html`<span class="hint">${hint}</span>`}
  </label>`;
}

export function Segmented({ options, value, onChange, label }) {
  return html`<div class="segmented" role="tablist" aria-label=${label}>
    ${options.map((o) => html`<button type="button" role="tab" aria-selected=${o.value === value ? 'true' : 'false'}
      class=${cls(o.value === value && 'active')} onClick=${() => onChange(o.value)}>
      ${o.icon && html`<${Icon} name=${o.icon} size=${16} />`}${o.label}</button>`)}
  </div>`;
}

/** A button that opens a small popover menu of actions. */
export function Menu({ items, icon = 'ellipsis', label = 'More', text, align = 'right', buttonClass = 'icon-btn', size = 18, up = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.composedPath ? e.composedPath()[0] : e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    const offs = [onRoot('pointerdown', close), onRoot('keydown', esc)];
    return () => offs.forEach((off) => off());
  }, [open]);
  return html`<div class=${cls('menu-wrap', open && 'open')} ref=${ref}>
    <button type="button" class=${buttonClass} aria-label=${label} title=${text ? undefined : label} aria-haspopup="menu" aria-expanded=${open ? 'true' : 'false'}
      onClick=${(e) => { e.stopPropagation(); setOpen(!open); }}><${Icon} name=${icon} size=${size} />${text && html`<span>${text}</span>`}</button>
    ${open && html`<div class=${cls('menu', `menu-${align}`, up && 'menu-up')} role="menu">
      ${items.filter(Boolean).map((it) => it === '-' ? html`<div class="menu-sep" role="separator"></div>` : html`
        <button type="button" role="menuitem" class=${cls('menu-item', it.danger && 'danger', it.hint && 'with-hint')} disabled=${it.disabled}
          onClick=${(e) => { e.stopPropagation(); setOpen(false); it.onClick(); }}>
          ${it.icon && html`<${Icon} name=${it.icon} size=${it.hint ? 18 : 16} />`}
          <span class="menu-text"><span>${it.label}</span>${it.hint && html`<span class="menu-hint">${it.hint}</span>`}</span>
        </button>`)}
    </div>`}
  </div>`;
}

export function EmptyState({ icon = 'message-circle', title, body, action }) {
  return html`<div class="empty">
    <div class="empty-icon"><${Icon} name=${icon} size=${28} /></div>
    <div class="empty-title">${title}</div>
    ${body && html`<div class="empty-body">${body}</div>`}
    ${action}
  </div>`;
}

export function Toasts() {
  return html`<div class="toasts" role="status" aria-live="polite">
    ${store.toasts.map((t) => html`<div key=${t.id} class=${cls('toast', t.kind)}>${t.message}</div>`)}
  </div>`;
}

/** Centered dialog. `modal` in the store is either {kind:'confirm',...} or {title, render}. */
export function ModalHost() {
  const m = store.modal;
  useEffect(() => {
    if (!m) return undefined;
    return onRoot('keydown', (e) => {
      if (e.key === 'Escape') {
        if (m.kind === 'confirm') m.resolve(false);
        else closeModal();
      }
    });
  }, [m]);
  if (!m) return null;
  if (m.kind === 'confirm') {
    return html`<div class="overlay" onClick=${(e) => { if (e.target === e.currentTarget) m.resolve(false); }}>
      <div class="dialog small" role="alertdialog" aria-modal="true" aria-label=${m.title}>
        <h2 class="dialog-title">${m.title}</h2>
        ${m.body && html`<p class="dialog-body">${m.body}</p>`}
        <div class="dialog-actions">
          <button class="btn ghost" onClick=${() => m.resolve(false)}>Cancel</button>
          <button class=${cls('btn', m.danger ? 'danger' : 'primary')} onClick=${() => m.resolve(true)}>${m.confirm}</button>
        </div>
      </div>
    </div>`;
  }
  return html`<div class="overlay" onClick=${(e) => { if (e.target === e.currentTarget) closeModal(); }}>
    <div class=${cls('dialog', m.size)} role="dialog" aria-modal="true" aria-label=${m.title}>
      ${m.title && html`<div class="dialog-head"><h2 class="dialog-title">${m.title}</h2>
        <button class="icon-btn" aria-label="Close" onClick=${closeModal}><${Icon} name="x" /></button></div>`}
      ${typeof m.render === 'function' ? html`<${m.render} />` : m.render}
    </div>
  </div>`;
}

/** Right-hand drawer used for the chat menu and similar panels. */
export function Sheet({ open, onClose, title, children, back }) {
  useEffect(() => {
    if (!open) return undefined;
    return onRoot('keydown', (e) => { if (e.key === 'Escape') onClose(); });
  }, [open]);
  return html`<div class=${cls('sheet-wrap', open && 'open')} aria-hidden=${open ? 'false' : 'true'}>
    <div class="sheet-scrim" onClick=${onClose}></div>
    <aside class="sheet" role="dialog" aria-label=${title}>
      <div class="sheet-head">
        ${back ? html`<button class="icon-btn" aria-label="Back" onClick=${back}><${Icon} name="arrow-left" /></button>` : null}
        <h2 class="sheet-title">${title}</h2>
        <button class="icon-btn" aria-label="Close" onClick=${onClose}><${Icon} name="x" /></button>
      </div>
      <div class="sheet-body">${open ? children : null}</div>
    </aside>
  </div>`;
}

export function ImagePicker({ value, onChange, name, size = 96, label = 'Change image', round = true }) {
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    const file = await pickFile('image/png,image/jpeg,image/webp,image/gif');
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };
  return html`<div class="image-picker">
    <button type="button" class=${cls('image-picker-btn', round && 'round')} onClick=${pick} aria-label=${label} title=${label}>
      <${Avatar} src=${value} name=${name} size=${size} round=${round} />
      <span class="image-picker-badge">${busy ? html`<${Spinner} size=${14} />` : html`<${Icon} name="pencil" size=${14} />`}</span>
    </button>
    ${value && html`<button type="button" class="link-btn" onClick=${() => onChange('')}>Remove</button>`}
  </div>`;
}

export function setSidebar(open) {
  setStore({ sidebarOpen: open });
}
