// Shared helpers: Preact + htm, environment (web page or notebook widget), routing, API client,
// streaming, global store, formatting.
import { h, render, Component, Fragment, createContext } from 'preact';
import { useState, useEffect, useRef, useMemo, useCallback, useReducer, useLayoutEffect, useContext } from 'preact/hooks';
import htm from 'htm';

export const html = htm.bind(h);
export { h, render, Component, Fragment, createContext, useState, useEffect, useRef, useMemo, useCallback, useReducer, useLayoutEffect, useContext };

// ------------------------------------------------------------ environment
// The same bundle runs as a normal web page (served by the FastAPI app) and inside a notebook
// output (anywidget). In the notebook there is no URL to own and no direct network access:
// requests travel over the widget's message channel (see bridge.js) and routing is in memory.
export const env = {
  embedded: false,
  root: null,                   // the .cc-root element
  fetch: (...args) => fetch(...args),
  streamTransport: 'sse',       // 'sse' or 'ws' (Cloudflare quick tunnels buffer SSE)
};

export function configureEnv(patch) {
  Object.assign(env, patch);
}

/** Width of the app itself (the notebook output can be narrower than the window). */
export function appWidth() {
  return env.root ? env.root.clientWidth || window.innerWidth : window.innerWidth;
}
export function isNarrow() {
  return appWidth() <= 900;
}

/** Listen for keyboard/pointer events where the app receives them. */
export function onRoot(type, handler, opts) {
  const target = env.embedded && env.root ? env.root : document;
  target.addEventListener(type, handler, opts);
  return () => target.removeEventListener(type, handler, opts);
}

/** Focus without scrolling the page that hosts the widget. */
export function focusEl(el) {
  if (!el) return;
  try { el.focus({ preventScroll: env.embedded }); } catch (_) { el.focus(); }
}

/** Scroll an element to the middle of its own scroll box only (never the host page). */
export function revealInApp(el) {
  if (!el) return;
  const box = el.closest('.messages, .sheet-body, .main');
  if (!box) return;
  const delta = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
  box.scrollTo({ top: box.scrollTop + delta - Math.max(0, (box.clientHeight - el.offsetHeight) / 2), behavior: 'smooth' });
}

/** Find an element by id inside the app (works inside a shadow root too). */
export function findInApp(id) {
  const scope = env.root || document;
  return scope.querySelector(`#${CSS.escape(id)}`);
}

// ------------------------------------------------------------------ store
const listeners = new Set();
export const store = {
  ready: false,
  authRequired: false,
  appName: 'foxfire',
  profile: {},
  prefs: {},
  gen: {},
  defaults: {},
  styles: {},
  limits: {},
  characters: [],
  personas: [],
  chats: [],
  mutedWords: [],
  status: { ready: false },
  sidebarOpen: true,
  fullscreen: false,
  toasts: [],
  modal: null,
};

export function setStore(patch) {
  Object.assign(store, typeof patch === 'function' ? patch(store) : patch);
  listeners.forEach((l) => l());
}

export function useStore() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    listeners.add(force);
    return () => listeners.delete(force);
  }, []);
  return store;
}

// --------------------------------------------------------------- routing
const routeListeners = new Set();
let memLoc = { pathname: '/', search: '', hash: '' };
const memStack = [];

function parsePath(path) {
  const u = new URL(path, 'http://app.local');
  return { pathname: u.pathname, search: u.search, hash: u.hash };
}

export function getLocation() {
  if (env.embedded) return memLoc;
  return { pathname: location.pathname, search: location.search, hash: location.hash };
}

function notifyRoute() {
  routeListeners.forEach((l) => l());
}

export function navigate(path, { replace = false } = {}) {
  const cur = getLocation();
  if (path === cur.pathname + cur.search + cur.hash) return;
  if (env.embedded) {
    if (!replace) memStack.push(cur);
    if (memStack.length > 50) memStack.shift();
    memLoc = parsePath(path);
  } else {
    history[replace ? 'replaceState' : 'pushState']({}, '', path);
  }
  notifyRoute();
  if (isNarrow()) setStore({ sidebarOpen: false });
  const main = env.root && env.root.querySelector('.main');
  if (main && !replace) main.scrollTop = 0;
}

export function goBack(fallback = '/') {
  if (env.embedded) {
    if (memStack.length) {
      memLoc = memStack.pop();
      notifyRoute();
    } else {
      navigate(fallback);
    }
    return;
  }
  if (history.length > 1) history.back();
  else navigate(fallback);
}

window.addEventListener('popstate', () => { if (!env.embedded) notifyRoute(); });

export function useRoute() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    routeListeners.add(force);
    return () => routeListeners.delete(force);
  }, []);
  const loc = getLocation();
  return { path: loc.pathname, query: new URLSearchParams(loc.search), hash: loc.hash.replace(/^#/, '') };
}

/** onClick handler for <a href> links: in-app navigation instead of a page load. */
export function link(e, path) {
  if (!env.embedded && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return;
  e.preventDefault();
  navigate(path);
}

// ------------------------------------------------------------------- api
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function errorFrom(r) {
  let msg = `${r.status} ${r.statusText || 'Error'}`;
  try {
    const j = await r.json();
    if (j.detail) msg = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail);
  } catch (_) { /* not JSON */ }
  if (r.status === 401) setStore({ authRequired: true });
  return new ApiError(msg, r.status);
}

export async function api(path, { method = 'GET', body, raw, headers = {} } = {}) {
  const opts = { method, headers: { ...headers }, credentials: 'same-origin' };
  if (raw !== undefined) {
    opts.body = raw;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let r;
  try {
    r = await env.fetch(path, opts);
  } catch (e) {
    throw new ApiError(env.embedded ? 'Lost connection to the notebook. Re-run the app cell.' : 'Network error. Is the server still running?', 0);
  }
  if (!r.ok) throw await errorFrom(r);
  const ct = r.headers.get('content-type') || '';
  return ct.includes('application/json') ? r.json() : r.text();
}

/**
 * Start (POST) or resume (GET) a streamed generation and call onEvent(name, data) for
 * every event: start, delta, done, error.
 */
export async function streamEvents(path, { body, method = 'POST', signal, onEvent }) {
  if (env.streamTransport === 'ws' && !env.embedded && typeof WebSocket !== 'undefined') {
    return streamViaWebSocket(path, { body, method, signal, onEvent });
  }
  const opts = { method, credentials: 'same-origin', signal, headers: { Accept: 'text/event-stream' } };
  if (method !== 'GET') {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body || {});
  }
  const r = await env.fetch(path, opts);
  if (!r.ok) throw await errorFrom(r);
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      let event = 'message';
      let data = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trimStart();
      }
      if (data) onEvent(event, JSON.parse(data));
    }
  }
}

// Tunnels such as Cloudflare quick tunnels hold back text/event-stream responses, so there the
// generation is started with a normal JSON request and its tokens arrive over a WebSocket.
async function streamViaWebSocket(path, { body, method, signal, onEvent }) {
  let gid;
  if (method === 'GET') {
    const m = path.match(/\/api\/generations\/([^/]+)\//);
    gid = m && m[1];
  } else {
    const start = await api(path, { method, body: body || {}, headers: { 'X-Stream': 'ws' } });
    onEvent('start', start);
    gid = start.generation && start.generation.id;
  }
  if (!gid) return;
  const url = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/api/generations/${encodeURIComponent(gid)}/ws`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const finished = await new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      let done = false;
      const onAbort = () => {
        try { ws.close(); } catch (_) { /* closed */ }
        reject(new DOMException('Aborted', 'AbortError'));
      };
      if (signal) {
        if (signal.aborted) return onAbort();
        signal.addEventListener('abort', onAbort, { once: true });
      }
      ws.onmessage = (m) => {
        let msg;
        try { msg = JSON.parse(m.data); } catch (_) { return; }
        if (msg.event === 'ping') return;
        if (msg.event === 'error' && msg.data && msg.data.gone) { done = true; return; }
        onEvent(msg.event, msg.data);
        if (msg.event === 'done' || msg.event === 'error') done = true;
      };
      ws.onclose = () => {
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve(done);
      };
    });
    if (finished) return;
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
}

export async function uploadImage(file) {
  if (!file) return '';
  if (file.size > 12 * 1024 * 1024) throw new Error('Image is too large (max 12 MB)');
  const { url } = await api('/api/upload', { method: 'POST', raw: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } });
  return url;
}

export function pickFile(accept = 'image/*') {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files[0] || null);
    input.click();
  });
}

function filenameFrom(r, url) {
  const cd = r.headers.get('content-disposition') || '';
  const m = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  if (m) return decodeURIComponent(m[1]);
  return url.split('?')[0].split('/').pop() || 'download';
}

/** Download a file from the app server (works through the notebook bridge too). */
export async function download(url) {
  if (!env.embedded) {
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  try {
    const r = await env.fetch(url, { method: 'GET' });
    if (!r.ok) throw await errorFrom(r);
    const blob = await r.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filenameFrom(r, url);
    (env.root || document.body).appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 60000);
  } catch (e) {
    toastError(e);
  }
}

// --------------------------------------------------------------- toasts
let toastId = 0;
export function toast(message, kind = 'info', ms = 3200) {
  const id = ++toastId;
  setStore({ toasts: [...store.toasts, { id, message, kind }] });
  setTimeout(() => setStore({ toasts: store.toasts.filter((t) => t.id !== id) }), ms);
}
export function toastError(e) {
  toast(e && e.message ? e.message : String(e), 'error', 5000);
}

// --------------------------------------------------------------- modals
let modalResolve = null;
export function openModal(content) {
  setStore({ modal: content });
}
export function closeModal() {
  setStore({ modal: null });
  if (modalResolve) {
    modalResolve(false);
    modalResolve = null;
  }
}
export function confirmDialog({ title, body, confirm = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    modalResolve = resolve;
    setStore({ modal: { kind: 'confirm', title, body, confirm, danger, resolve: (v) => { modalResolve = null; setStore({ modal: null }); resolve(v); } } });
  });
}

// --------------------------------------------------------------- refresh
export async function refreshChats() {
  try {
    setStore({ chats: await api('/api/chats?limit=200') });
  } catch (e) { /* ignore */ }
}
export async function refreshCharacters() {
  try {
    setStore({ characters: await api('/api/characters') });
  } catch (e) { /* ignore */ }
}
export async function refreshPersonas() {
  try {
    setStore({ personas: await api('/api/personas') });
  } catch (e) { /* ignore */ }
}
export function charById(id) {
  return store.characters.find((c) => c.id === id);
}

// ------------------------------------------------------------ formatting
export function compactNumber(n) {
  n = Number(n) || 0;
  if (n < 1000) return String(n);
  if (n < 1e6) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'm';
}

export function timeAgo(ts) {
  const s = Date.now() / 1000 - ts;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(ts * 1000).toLocaleDateString();
}

export function stripMarkdown(s) {
  return (s || '').replace(/[*_~`#>]/g, '').replace(/\s+/g, ' ').trim();
}

export function cls(...parts) {
  return parts.filter(Boolean).join(' ');
}

export function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Could not copy', 'error'));
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  toast('Copied');
  return Promise.resolve();
}

export function savePrefs(patch) {
  setStore({ prefs: { ...store.prefs, ...patch } });
  applyTheme();
  return api('/api/settings', { method: 'PATCH', body: { prefs: patch } }).catch(toastError);
}

export function applyTheme() {
  const t = store.prefs.theme || 'dark';
  const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const targets = env.embedded ? [env.root] : [env.root, document.documentElement];
  for (const el of targets) {
    if (!el) continue;
    el.dataset.theme = dark ? 'dark' : 'light';
    el.dataset.fontSize = store.prefs.font_size || 'md';
  }
  try { localStorage.setItem('cc-theme', dark ? 'dark' : 'light'); } catch (_) { /* private mode */ }
}
