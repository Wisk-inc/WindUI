// Character profile page.
import { html, useState, useEffect, useStore, navigate, link, api, toast, toastError, refreshCharacters, download, compactNumber, timeAgo, stripMarkdown, plural, cls } from '../lib.js';
import { Icon, Avatar, Spinner, EmptyState } from '../ui.js';
import { openCharacter, startNewChat } from './chat.js';
import { renderMarkdown } from '../md.js';
import { CharacterCard } from './home.js';

/** Characters that share the most tags with `c` (public ones first). */
function similarTo(c, all) {
  const tags = new Set(c.tags || []);
  return all.filter((x) => x.id !== c.id && (x.visibility || 'public') !== 'private')
    .map((x) => [x, (x.tags || []).filter((t) => tags.has(t)).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || (b[0].interactions || 0) - (a[0].interactions || 0))
    .slice(0, 6).map(([x]) => x);
}

export function CharacterPage({ id }) {
  const s = useStore();
  const [c, setC] = useState(null);
  const [chats, setChats] = useState([]);
  const [err, setErr] = useState('');
  const load = () => Promise.all([api(`/api/characters/${id}`), api(`/api/chats?character_id=${encodeURIComponent(id)}`)])
    .then(([ch, list]) => { setC(ch); setChats(list.filter((x) => x.member_ids.length === 1)); })
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);
  if (err) return html`<div class="page-center"><${EmptyState} icon="triangle-alert" title="Character not found" body=${err} /></div>`;
  if (!c) return html`<div class="page-center"><${Spinner} size=${28} /></div>`;
  const like = async () => {
    try { await api(`/api/characters/${id}/like`, { method: 'POST', body: { liked: !c.liked } }); await refreshCharacters(); load(); } catch (e) { toastError(e); }
  };
  return html`<div class="page character-page">
    <header class="char-hero">
      <${Avatar} src=${c.avatar} name=${c.name} size=${120} />
      <h1 class="char-hero-name">${c.name}</h1>
      ${c.tagline && html`<div class="char-hero-tagline">${c.tagline}</div>`}
      <div class="muted small">By @${c.creator || 'you'} · <${Icon} name="message-circle" size=${13} /> ${compactNumber(c.interactions)}
        · ${c.visibility === 'public' ? 'Public' : c.visibility === 'unlisted' ? 'Unlisted' : 'Private'}</div>
      <div class="char-hero-actions">
        <button class="btn primary" onClick=${() => openCharacter(id)}><${Icon} name="message-circle" size=${17} />Chat</button>
        <button class="btn ghost" onClick=${() => startNewChat(id)}><${Icon} name="message-square-plus" size=${17} />New chat</button>
        <button class=${cls('btn', c.liked ? 'primary-soft' : 'ghost')} onClick=${like}><${Icon} name="heart" size=${17} fill=${c.liked ? 'currentColor' : 'none'} />${c.liked ? 'Liked' : 'Like'}</button>
        <button class="btn ghost" onClick=${() => navigate(`/group/new?with=${id}`)}><${Icon} name="users" size=${17} />Group chat</button>
        <button class="btn ghost" onClick=${() => navigate(`/edit/${id}`)}><${Icon} name="pencil" size=${17} />Edit</button>
        <button class="btn ghost" onClick=${() => download(`/api/characters/${id}/export?format=json`)}><${Icon} name="share-2" size=${17} />Export</button>
      </div>
      ${c.tags.length > 0 && html`<div class="chips center">${c.tags.map((t) => html`<span class="chip small static">${t}</span>`)}</div>`}
    </header>
    ${c.description && html`<section class="section"><div class="section-head"><h2>About</h2></div><p class="char-about">${c.description}</p></section>`}
    ${c.greeting && html`<section class="section"><div class="section-head"><h2>Greeting</h2></div>
      <div class="greeting-preview md" dangerouslySetInnerHTML=${{ __html: renderMarkdown(c.greeting) }}></div></section>`}
    <section class="section">
      <div class="section-head"><h2>Your chats</h2><span class="muted">${chats.length}</span></div>
      ${chats.length ? html`<div class="list">${chats.map((ch) => html`<a class="list-row" href=${`/chat/${ch.id}`} onClick=${(e) => link(e, `/chat/${ch.id}`)}>
          <span class="list-main"><span class="list-title">${ch.title || timeAgo(ch.updated_at)}</span>
            <span class="list-sub">${stripMarkdown(ch.last_message || '').slice(0, 140)}</span></span>
          <span class="list-meta">${plural(ch.turn_count, 'message')}</span></a>`)}</div>`
        : html`<p class="muted">No chats yet.</p>`}
    </section>
    ${similarTo(c, s.characters).length > 0 && html`<section class="section">
      <div class="section-head"><h2>Similar characters</h2></div>
      <div class="card-grid">${similarTo(c, s.characters).map((x) => html`<${CharacterCard} key=${x.id} c=${x} />`)}</div>
    </section>`}
  </div>`;
}
