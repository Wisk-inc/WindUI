// Create a group chat with several characters.
import { html, useState, useStore, navigate, goBack, api, toastError, refreshChats, cls } from '../lib.js';
import { Icon, Avatar, Field } from '../ui.js';

export function GroupCreator({ preselect }) {
  const s = useStore();
  const [ids, setIds] = useState(preselect ? [preselect] : []);
  const [title, setTitle] = useState('');
  const [scenario, setScenario] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const toggle = (id) => setIds((x) => (x.includes(id) ? x.filter((i) => i !== id) : x.length >= 8 ? x : [...x, id]));
  const shown = s.characters.filter((c) => !q || `${c.name} ${c.tagline} ${c.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  const create = async () => {
    setBusy(true);
    try {
      const b = await api('/api/chats', { method: 'POST', body: { character_ids: ids, title, scenario } });
      await refreshChats();
      navigate(`/chat/${b.chat.id}`);
    } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  return html`<div class="page form-page">
    <header class="form-head">
      <button class="icon-btn" aria-label="Back" onClick=${() => goBack('/')}><${Icon} name="arrow-left" /></button>
      <h1>New group chat</h1>
    </header>
    <div class="form-card">
      <p class="muted">Pick two or more characters. They take turns replying, answer when you mention them by name, and can keep talking to each other with Auto.</p>
      <div class="selected-row">
        ${ids.map((id) => { const c = s.characters.find((x) => x.id === id); return c && html`<button class="chip" onClick=${() => toggle(id)}>
          <${Avatar} src=${c.avatar} name=${c.name} size=${20} />${c.name}<${Icon} name="x" size=${14} /></button>`; })}
        ${!ids.length && html`<span class="muted small">No characters selected</span>`}
      </div>
      <input class="input" type="search" placeholder="Search characters" value=${q} onInput=${(e) => setQ(e.target.value)} />
      <div class="pick-grid">
        ${shown.map((c) => html`<button type="button" class=${cls('pick', ids.includes(c.id) && 'active')} aria-pressed=${ids.includes(c.id) ? 'true' : 'false'}
          onClick=${() => toggle(c.id)}>
          <${Avatar} src=${c.avatar} name=${c.name} size=${44} />
          <span class="pick-text"><span class="pick-name">${c.name}</span><span class="pick-sub">${c.tagline}</span></span>
          <span class="pick-check">${ids.includes(c.id) && html`<${Icon} name="check" size=${16} />`}</span>
        </button>`)}
      </div>
      <${Field} label="Chat name (optional)" value=${title} onInput=${setTitle} max=${80} placeholder="e.g. The Midnight Tavern" />
      <${Field} label="Scenario (optional)" multiline rows=${3} value=${scenario} onInput=${setScenario} max=${s.limits.scenario || 4000}
        placeholder="Where are you and what is happening? e.g. Everyone is stuck in an elevator between floors." />
      <div class="form-actions"><span class="spacer"></span>
        <button class="btn primary" disabled=${busy || ids.length < 2} onClick=${create}><${Icon} name="users" size=${16} />Start group chat</button>
      </div>
    </div>
  </div>`;
}
