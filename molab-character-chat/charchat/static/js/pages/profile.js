// Profile page (your characters, liked characters, personas) and the persona editor.
import {
  html, useState, useStore, store, setStore, navigate, link, api, toast, toastError, confirmDialog, refreshPersonas,
  closeModal, openModal, cls, compactNumber, plural,
} from '../lib.js';
import { Icon, Avatar, Field, Toggle, ImagePicker, EmptyState, Spinner } from '../ui.js';
import { CharacterCard } from './home.js';

export function PersonaEditor({ persona, onDone }) {
  const s = useStore();
  const [p, setP] = useState({ name: '', description: '', avatar: '', is_default: false, ...(persona || {}) });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));
  const finish = (result) => { if (onDone) onDone(result); else closeModal(); };
  const save = async () => {
    setBusy(true);
    try {
      const body = { name: p.name, description: p.description, avatar: p.avatar, is_default: p.is_default };
      const r = persona ? await api(`/api/personas/${persona.id}`, { method: 'PATCH', body }) : await api('/api/personas', { method: 'POST', body });
      await refreshPersonas();
      toast(persona ? 'Persona saved' : `Persona ${r.name} created`, 'success');
      finish(r);
    } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!(await confirmDialog({ title: `Delete persona ${persona.name}?`, confirm: 'Delete', danger: true }))) return;
    try { await api(`/api/personas/${persona.id}`, { method: 'DELETE' }); await refreshPersonas(); finish(null); } catch (e) { toastError(e); }
  };
  return html`<div class="dialog-content persona-editor">
    <div class="avatar-field"><${ImagePicker} value=${p.avatar} onChange=${set('avatar')} name=${p.name || '?'} size=${88} label="Persona image" /></div>
    <${Field} label="Name" required value=${p.name} onInput=${set('name')} max=${s.limits.persona_name || 40} placeholder="What characters call you" autoFocus=${!persona} />
    <${Field} label="Background" multiline rows=${5} value=${p.description} onInput=${set('description')} max=${s.limits.persona_description || 2000}
      placeholder="Who you are in the story: appearance, personality, history, relationship to the character..." />
    <${Toggle} label="Default for new chats" checked=${p.is_default} onChange=${set('is_default')} />
    <div class="dialog-actions">
      ${persona && html`<button class="btn danger-ghost" onClick=${remove}>Delete</button>`}
      <span class="spacer"></span>
      <button class="btn ghost" onClick=${() => finish(null)}>Cancel</button>
      <button class="btn primary" disabled=${busy || !p.name.trim()} onClick=${save}>${persona ? 'Save' : 'Create'}</button>
    </div>
  </div>`;
}

function ProfileEditor() {
  const s = useStore();
  const [p, setP] = useState({ ...s.profile });
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));
  const save = async () => {
    try {
      const r = await api('/api/profile', { method: 'PATCH', body: p });
      setStore({ profile: r });
      toast('Profile saved', 'success');
      closeModal();
    } catch (e) { toastError(e); }
  };
  return html`<div class="dialog-content">
    <div class="avatar-field"><${ImagePicker} value=${p.avatar} onChange=${set('avatar')} name=${p.display_name || p.username} size=${88} label="Profile image" /></div>
    <${Field} label="Display name" value=${p.display_name} onInput=${set('display_name')} max=${40} hint="Characters call you by this name unless you pick a persona." />
    <${Field} label="Username" value=${p.username} onInput=${(v) => set('username')(v.replace(/[^A-Za-z0-9_.-]/g, ''))} max=${24} hint="Shown as the creator of your characters (@username)." />
    <${Field} label="Bio" multiline rows=${3} value=${p.bio} onInput=${set('bio')} max=${500} />
    <div class="dialog-actions"><button class="btn ghost" onClick=${closeModal}>Cancel</button><button class="btn primary" onClick=${save}>Save</button></div>
  </div>`;
}

export function editProfile() {
  openModal({ title: 'Edit profile', render: ProfileEditor });
}

export function ProfilePage({ tab }) {
  const s = useStore();
  const mine = s.characters.filter((c) => !c.builtin);
  const liked = s.characters.filter((c) => c.liked);
  const name = s.profile.display_name || s.profile.username;
  const interactions = mine.reduce((n, c) => n + (c.interactions || 0), 0);
  const tabs = [['characters', 'Characters', mine.length], ['liked', 'Liked', liked.length], ['personas', 'Personas', s.personas.length]];
  const setTab = (t) => navigate(`/profile?tab=${t}`, { replace: true });
  const newPersona = () => openModal({ title: 'Create a persona', render: () => html`<${PersonaEditor} />` });

  return html`<div class="page profile-page">
    <header class="profile-head">
      <${Avatar} src=${s.profile.avatar} name=${name} size=${96} />
      <div class="profile-name">${name}</div>
      <div class="muted">@${s.profile.username}</div>
      ${s.profile.bio && html`<p class="profile-bio">${s.profile.bio}</p>`}
      <div class="profile-stats">
        <span><b>${mine.length}</b> characters</span><span><b>${s.chats.filter((c) => c.turn_count).length}</b> chats</span>
        <span><b>${compactNumber(interactions)}</b> interactions</span>
      </div>
      <div class="row gap center">
        <button class="btn ghost small" onClick=${editProfile}><${Icon} name="user-round-pen" size=${15} />Edit profile</button>
        <button class="btn ghost small" onClick=${() => navigate('/settings')}><${Icon} name="settings" size=${15} />Settings</button>
      </div>
    </header>
    <div class="tabs" role="tablist">
      ${tabs.map(([k, l, n]) => html`<button role="tab" aria-selected=${tab === k ? 'true' : 'false'} class=${cls('tab', tab === k && 'active')}
        onClick=${() => setTab(k)}>${l} <span class="tab-count">${n}</span></button>`)}
    </div>
    ${tab === 'characters' && html`<div class="card-grid">
      <a class="char-card create-card" href="/create" onClick=${(e) => link(e, '/create')}>
        <div class="create-card-icon"><${Icon} name="plus" size=${28} /></div>
        <div class="char-card-body"><div class="char-card-name">Create a character</div><div class="char-card-desc">Start from scratch, or import a character card.</div></div>
      </a>
      ${mine.map((c) => html`<${CharacterCard} key=${c.id} c=${c} />`)}
    </div>`}
    ${tab === 'liked' && (liked.length ? html`<div class="card-grid">${liked.map((c) => html`<${CharacterCard} key=${c.id} c=${c} />`)}</div>`
      : html`<${EmptyState} icon="heart" title="No liked characters yet" body="Tap Like in a chat's settings to save characters here." />`)}
    ${tab === 'personas' && html`<div class="persona-list">
      <button class="persona-row create" onClick=${newPersona}><span class="create-card-icon small"><${Icon} name="plus" size=${20} /></span>
        <span class="list-main"><span class="list-title">Create a persona</span><span class="list-sub">Personas let you be someone different in each chat.</span></span></button>
      ${s.personas.map((p) => html`<button class="persona-row" onClick=${() => openModal({ title: 'Edit persona', render: () => html`<${PersonaEditor} persona=${p} />` })}>
        <${Avatar} src=${p.avatar} name=${p.name} size=${44} />
        <span class="list-main"><span class="list-title">${p.name} ${p.is_default && html`<span class="tag">Default</span>`}</span>
          <span class="list-sub">${p.description || 'No background yet'}</span></span>
        <${Icon} name="pencil" size=${16} />
      </button>`)}
    </div>`}
  </div>`;
}
