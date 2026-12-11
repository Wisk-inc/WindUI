// App shell: boot, auth gate, sidebar, routing. `mount()` is called by entry.js.
import {
  html, render, useEffect, useState, useStore, useRoute, store, setStore, navigate, link, api, applyTheme,
  refreshChats, toastError, toast, cls, confirmDialog, openModal, closeModal, charById, env, configureEnv, isNarrow,
  savePrefs,
} from './lib.js';
import { Icon, Avatar, Toasts, ModalHost, Spinner, Menu, Field } from './ui.js';
import { HomePage, SearchPage } from './pages/home.js';
import { ChatPage, openCharacter, startNewChat } from './pages/chat.js';
import { CharacterEditor, importCharacterCard } from './pages/create.js';
import { ProfilePage, PersonaEditor } from './pages/profile.js';
import { SettingsPage } from './pages/settings.js';
import { CharacterPage } from './pages/character.js';
import { GroupCreator } from './pages/group.js';

// ------------------------------------------------------------------ boot
let bootTimer = 0;
async function boot() {
  clearTimeout(bootTimer);
  try {
    const auth = await api('/api/auth');
    configureEnv({ streamTransport: auth.stream === 'ws' ? 'ws' : 'sse' });
    setStore({ appName: auth.app_name || store.appName });
    if (auth.required && !auth.ok) {
      setStore({ authRequired: true, ready: true });
      return;
    }
    const b = await api('/api/bootstrap');
    setStore({
      ready: true, authRequired: false, bootError: null, appName: b.app_name, profile: b.profile, prefs: b.prefs,
      gen: b.gen,
      defaults: b.defaults, styles: b.styles, limits: b.limits, characters: b.characters, personas: b.personas,
      chats: b.chats, mutedWords: b.muted_words, status: b.status,
    });
    if (!env.embedded) document.title = b.app_name;
    applyTheme();
    let onboarded = false;
    try { onboarded = !!localStorage.getItem('cc-onboarded'); } catch (_) { /* private mode */ }
    if (!b.profile.display_name && !onboarded) setTimeout(showWelcome, 400);
  } catch (e) {
    if (e.status === 401) {
      setStore({ authRequired: true, ready: true });
    } else {
      // Usually the server is still starting (or restarting): keep trying quietly.
      setStore({ ready: true, bootError: e.message || 'The server did not answer.' });
      bootTimer = setTimeout(() => { if (store.bootError) boot(); }, 3000);
    }
  }
}

let pollTimer = 0;
async function pollStatus() {
  if (!store.authRequired && store.ready) {
    try {
      const s = await api('/api/status');
      const wasReady = store.status && store.status.ready;
      setStore({ status: s });
      if (!wasReady && s.ready) toast(`Model ready: ${s.label || s.model}`, 'success');
    } catch (_) { /* offline */ }
  }
  pollTimer = setTimeout(pollStatus, store.status && store.status.ready ? 15000 : 4000);
}

function markOnboarded() {
  try { localStorage.setItem('cc-onboarded', '1'); } catch (_) { /* private mode */ }
}

function showWelcome() {
  function Welcome() {
    const [name, setName] = useState('');
    const save = async () => {
      markOnboarded();
      if (name.trim()) {
        try {
          const p = await api('/api/profile', { method: 'PATCH', body: { display_name: name.trim() } });
          setStore({ profile: p });
        } catch (e) { toastError(e); }
      }
      closeModal();
    };
    return html`<form class="dialog-content" onSubmit=${(e) => { e.preventDefault(); save(); }}>
      <p class="muted">Characters will call you by this name. You can change it any time in Settings, or create personas for different roles.</p>
      <${Field} label="Your name" value=${name} onInput=${setName} max=${40} placeholder="e.g. Alex" autoFocus />
      <div class="dialog-actions">
        <button type="button" class="btn ghost" onClick=${() => { markOnboarded(); closeModal(); }}>Skip</button>
        <button type="submit" class="btn primary">Continue</button>
      </div>
    </form>`;
  }
  openModal({ title: `Welcome to ${store.appName}`, render: Welcome, size: 'small' });
}

// ------------------------------------------------------------- auth gate
function AuthGate() {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api('/api/auth', { method: 'POST', body: { key: key.trim() } });
      setStore({ authRequired: false, ready: false });
      await boot();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };
  return html`<div class="auth-screen">
    <form class="auth-card" onSubmit=${submit}>
      <div class="brand big">${store.appName}</div>
      <p class="muted">This chat is private. Enter the access key printed in your notebook, or open the full link that includes <code>?key=</code>.</p>
      <input class="input" type="password" autocomplete="current-password" placeholder="Access key" value=${key} aria-label="Access key"
        onInput=${(e) => setKey(e.target.value)} autoFocus />
      ${err && html`<div class="form-error">${err}</div>`}
      <button class="btn primary wide" disabled=${busy || !key.trim()}>${busy ? html`<${Spinner} />` : 'Enter'}</button>
    </form>
  </div>`;
}

// --------------------------------------------------------------- sidebar
/** One row per character (their most recent chat) plus one row per group chat, newest first. */
export function recentRows(chats, activeChatId) {
  const rows = [];
  const seen = new Set();
  for (const c of chats) {
    if (!c.turn_count && c.id !== activeChatId) continue;
    const members = (c.member_ids || []).map(charById).filter(Boolean);
    if (!members.length) continue;
    if (members.length > 1) {
      rows.push({ key: c.id, chat: c, members, group: true });
    } else if (!seen.has(members[0].id)) {
      seen.add(members[0].id);
      rows.push({ key: members[0].id, chat: c, members, group: false });
    }
  }
  return rows;
}

function SidebarRow({ row, active }) {
  const { chat, members, group } = row;
  const first = members[0];
  const title = group ? (chat.title || members.map((m) => m.name).join(', ')) : first.name;
  const sub = group ? members.map((m) => m.name.split(' ')[0]).join(', ') : (first.tagline || '');
  const del = async () => {
    if (!(await confirmDialog({ title: 'Delete this chat?', body: 'The conversation will be permanently deleted.', confirm: 'Delete', danger: true }))) return;
    try {
      await api(`/api/chats/${chat.id}`, { method: 'DELETE' });
      await refreshChats();
      if (active) navigate('/');
    } catch (e) { toastError(e); }
  };
  return html`<div class=${cls('sb-chat', active && 'active')}>
    <a href=${`/chat/${chat.id}`} onClick=${(e) => link(e, `/chat/${chat.id}`)} class="sb-chat-link" title=${title}>
      ${group
        ? html`<span class="avatar-stack sb-stack">${members.slice(0, 2).map((m) => html`<${Avatar} src=${m.avatar} name=${m.name} size=${26} />`)}</span>`
        : html`<${Avatar} src=${first.avatar} name=${first.name} size=${36} />`}
      <span class="sb-chat-text">
        <span class="sb-chat-name">${title}</span>
        ${sub && html`<span class="sb-chat-sub">${sub}</span>`}
      </span>
    </a>
    <${Menu} label="Chat options" size=${16} buttonClass="icon-btn small" items=${[
      !group && { label: 'New chat', icon: 'message-square-plus', onClick: () => startNewChat(first.id) },
      !group && { label: 'View character', icon: 'user-round', onClick: () => navigate(`/character/${first.id}`) },
      { label: 'Delete chat', icon: 'trash-2', danger: true, onClick: del },
    ]} />
  </div>`;
}

function toggleFullscreen() {
  const root = env.root;
  if (!root) return;
  const doc = root.ownerDocument;
  if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {});
  else if (root.requestFullscreen) root.requestFullscreen().catch(() => toast('Full screen is not available here', 'error'));
}

function Sidebar() {
  const s = useStore();
  const { path } = useRoute();
  const activeChat = path.startsWith('/chat/') ? path.split('/')[2] : null;
  const rows = recentRows(s.chats, activeChat);
  const activeChatObj = s.chats.find((c) => c.id === activeChat);
  const activeChar = activeChatObj && activeChatObj.member_ids.length === 1 ? activeChatObj.member_ids[0] : null;
  const status = s.status || {};
  const createItems = [
    { label: 'Character', hint: 'Design a personality and start chatting', icon: 'user-plus', onClick: () => navigate('/create') },
    { label: 'Group chat', hint: 'Chat with several characters at once', icon: 'users', onClick: () => navigate('/group/new') },
    { label: 'Persona', hint: 'Who you are when you chat', icon: 'circle-user-round', onClick: () => openModal({ title: 'Create a persona', render: () => html`<${PersonaEditor} />` }) },
    '-',
    { label: 'Import character card', hint: 'PNG or JSON (Tavern V1/V2/V3)', icon: 'upload', onClick: importCharacterCard },
  ];
  const nav = (href, icon, label) => html`<a href=${href} onClick=${(e) => link(e, href)}
    class=${cls('sb-nav', (href === '/' ? path === '/' : path.startsWith(href)) && 'active')}><${Icon} name=${icon} size=${19} /><span>${label}</span></a>`;
  const name = s.profile.display_name || s.profile.username;
  return html`<aside class=${cls('sidebar', s.sidebarOpen && 'open')} aria-label="Sidebar">
    <div class="sb-top">
      <a href="/" class="brand" onClick=${(e) => link(e, '/')}>${s.appName}</a>
      <div class="row">
        ${env.embedded && html`<button class="icon-btn" aria-label=${s.fullscreen ? 'Exit full screen' : 'Full screen'} title=${s.fullscreen ? 'Exit full screen' : 'Full screen'}
          onClick=${toggleFullscreen}><${Icon} name=${s.fullscreen ? 'minimize-2' : 'maximize-2'} size=${18} /></button>`}
        <button class="icon-btn" aria-label="Close sidebar" title="Close sidebar" onClick=${() => setStore({ sidebarOpen: false })}>
          <${Icon} name="panel-left-close" size=${19} /></button>
      </div>
    </div>
    <div class="sb-create">
      <${Menu} icon="plus" text="Create" label="Create" buttonClass="create-btn" align="left" items=${createItems} size=${18} />
    </div>
    <nav class="sb-navs">
      ${nav('/', 'compass', 'Discover')}
      ${nav('/search', 'search', 'Search')}
    </nav>
    <div class="sb-chats" aria-label="Recent chats">
      ${rows.length > 0 && html`<div class="sb-group-title">Recent</div>`}
      ${rows.map((r) => html`<${SidebarRow} key=${r.key} row=${r}
        active=${r.group ? r.chat.id === activeChat : (r.members[0].id === activeChar)} />`)}
      ${!rows.length && html`<div class="sb-empty">Your chats will appear here.</div>`}
    </div>
    <div class="sb-bottom">
      <a href="/settings#model" onClick=${(e) => link(e, '/settings#model')} class=${cls('model-pill', status.ready ? 'ready' : 'loading')}
        title=${status.ready ? `Model ready (${status.backend})` : (status.error || 'Waiting for the model server')}>
        <span class="dot"></span><span class="model-name">${status.label || status.model || 'Model'}</span>
        <span class="model-state">${status.ready ? 'Ready' : 'Loading…'}</span>
      </a>
      <div class="sb-user">
        <a href="/profile" class="sb-user-link" onClick=${(e) => link(e, '/profile')}>
          <${Avatar} src=${s.profile.avatar} name=${name} size=${32} />
          <span class="sb-user-name">${name}</span>
        </a>
        <${Menu} icon="settings" label="Account and settings" up=${true} items=${[
          { label: 'Profile', icon: 'user', onClick: () => navigate('/profile') },
          { label: 'Personas', icon: 'circle-user-round', onClick: () => navigate('/profile?tab=personas') },
          { label: 'Settings', icon: 'settings', onClick: () => navigate('/settings') },
          '-',
          { label: s.prefs.theme === 'light' ? 'Dark theme' : 'Light theme', icon: s.prefs.theme === 'light' ? 'moon' : 'sun',
            onClick: () => savePrefs({ theme: s.prefs.theme === 'light' ? 'dark' : 'light' }) },
        ]} />
      </div>
    </div>
  </aside>`;
}

// ---------------------------------------------------------------- router
function Router() {
  const { path, query } = useRoute();
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'chat' && parts[1]) return html`<${ChatPage} key=${parts[1]} chatId=${parts[1]} />`;
  if (parts[0] === 'character' && parts[1]) return html`<${CharacterPage} key=${parts[1]} id=${parts[1]} />`;
  if (parts[0] === 'talk' && parts[1]) return html`<${OpenCharacter} key=${parts[1]} id=${parts[1]} fresh=${query.get('new') === '1'} />`;
  if (parts[0] === 'create') return html`<${CharacterEditor} key="new" />`;
  if (parts[0] === 'edit' && parts[1]) return html`<${CharacterEditor} key=${parts[1]} id=${parts[1]} />`;
  if (parts[0] === 'group') return html`<${GroupCreator} preselect=${query.get('with')} />`;
  if (parts[0] === 'profile') return html`<${ProfilePage} tab=${query.get('tab') || 'characters'} />`;
  if (parts[0] === 'settings') return html`<${SettingsPage} />`;
  if (parts[0] === 'search') return html`<${SearchPage} q=${query.get('q') || ''} />`;
  return html`<${HomePage} />`;
}

function OpenCharacter({ id, fresh }) {
  useEffect(() => { openCharacter(id, { fresh, replace: true }); }, [id]);
  return html`<div class="page-center"><${Spinner} size=${28} /></div>`;
}

function App() {
  const s = useStore();
  useEffect(() => {
    const root = env.root;
    let wasNarrow = isNarrow();
    const ro = new ResizeObserver(() => {
      const narrow = isNarrow();
      if (narrow !== wasNarrow) setStore({ sidebarOpen: !narrow });
      wasNarrow = narrow;
    });
    if (root) ro.observe(root);
    // Inside a shadow root, document.fullscreenElement is the host; the shadow root knows the real element.
    const onFs = () => {
      const node = root && root.getRootNode ? root.getRootNode() : document;
      const el = node.fullscreenElement !== undefined ? node.fullscreenElement : document.fullscreenElement;
      setStore({ fullscreen: !!root && el === root });
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => { ro.disconnect(); document.removeEventListener('fullscreenchange', onFs); };
  }, []);
  if (!s.ready) return html`<div class="page-center"><${Spinner} size=${28} /></div>`;
  if (s.authRequired) return html`<${AuthGate} /><${Toasts} />`;
  if (s.bootError) {
    return html`<div class="page-center"><div class="empty"><div class="empty-title">Waiting for the chat server</div>
      <div class="empty-body">${s.bootError}</div>
      <div class="empty-body boot-retry"><${Spinner} size=${16} /> Trying again every few seconds</div>
      <button class="btn" onClick=${() => { setStore({ bootError: null, ready: false }); boot(); }}>Retry now</button>
      </div></div>`;
  }
  return html`<div class=${cls('layout', s.sidebarOpen && 'sb-open')}>
    <${Sidebar} />
    <div class="sb-backdrop" onClick=${() => setStore({ sidebarOpen: false })}></div>
    ${!s.sidebarOpen && html`<button class="icon-btn sb-open-btn" aria-label="Open sidebar" title="Open sidebar"
      onClick=${() => setStore({ sidebarOpen: true })}><${Icon} name="panel-left-open" size=${19} /></button>`}
    <main class="main">
      <${Router} />
    </main>
  </div>
  <${ModalHost} />
  <${Toasts} />`;
}

/**
 * Mount the app into `root` (an element with class cc-root).
 * options.embedded: running inside a notebook widget; options.fetch: request function to use.
 */
export function mount(root, { embedded = false, fetch: fetchFn } = {}) {
  configureEnv({ root, embedded: !!embedded, ...(fetchFn ? { fetch: fetchFn } : {}) });
  if (embedded) {
    // Keep keystrokes inside the app so notebook shortcuts never fire while typing.
    for (const type of ['keydown', 'keyup', 'keypress']) root.addEventListener(type, (e) => e.stopPropagation());
  }
  setStore({ sidebarOpen: !isNarrow() });
  applyTheme();
  render(html`<${App} />`, root);
  boot().then(() => { clearTimeout(pollTimer); pollTimer = setTimeout(pollStatus, 3000); });
  return () => {
    clearTimeout(pollTimer);
    clearTimeout(bootTimer);
    render(null, root);
  };
}
