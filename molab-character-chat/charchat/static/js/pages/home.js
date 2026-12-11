// Discover (home) and Search pages.
import { html, useState, useEffect, useRef, useStore, navigate, link, compactNumber, cls, charById, timeAgo, stripMarkdown, env, focusEl} from '../lib.js';
import { Icon, Avatar, EmptyState } from '../ui.js';
import { openCharacter } from './chat.js';

export function CharacterCard({ c }) {
  return html`<a href=${`/talk/${c.id}`} class="char-card" title=${c.name}
    onClick=${(e) => { if (!env.embedded && (e.metaKey || e.ctrlKey || e.shiftKey)) return; e.preventDefault(); openCharacter(c.id); }}>
    <${Avatar} src=${c.avatar} name=${c.name} size=${96} height=${128} round=${false} class="char-card-img" />
    <div class="char-card-body">
      <div class="char-card-name">${c.name}</div>
      <div class="char-card-by">By @${c.creator || 'you'}</div>
      <div class="char-card-desc">${c.tagline || c.description}</div>
      <div class="char-card-stats"><${Icon} name="message-circle" size=${13} /><span>${compactNumber(c.interactions)}</span>
        ${c.liked && html`<${Icon} name="heart" size=${13} fill="currentColor" class="liked" />`}</div>
    </div>
  </a>`;
}

function Carousel({ title, items, render: renderItem, action }) {
  const ref = useRef();
  const scroll = (dir) => ref.current && ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  if (!items.length) return null;
  return html`<section class="section">
    <div class="section-head">
      <h2>${title}</h2>
      <div class="section-actions">${action}
        <button class="icon-btn small" aria-label="Scroll left" onClick=${() => scroll(-1)}><${Icon} name="chevron-left" size=${18} /></button>
        <button class="icon-btn small" aria-label="Scroll right" onClick=${() => scroll(1)}><${Icon} name="chevron-right" size=${18} /></button>
      </div>
    </div>
    <div class="carousel" ref=${ref}>${items.map(renderItem)}</div>
  </section>`;
}

const SUGGESTIONS = [
  { icon: 'book-open', title: 'Learn something new', sub: 'Professor Ada Quill', id: 'c_professor_quill' },
  { icon: 'globe', title: 'Practice a language', sub: 'Nova', id: 'c_nova_language' },
  { icon: 'swords', title: 'Start an adventure', sub: 'The Dungeon Master', id: 'c_dungeon_master' },
  { icon: 'square-pen', title: 'Write a story together', sub: 'Sol', id: 'c_sol_writer' },
  { icon: 'users', title: 'Practice an interview', sub: 'Morgan Reyes', id: 'c_interview_coach' },
];

function shuffleDaily(arr) {
  const seed = Math.floor(Date.now() / 86400000);
  return [...arr].map((v, i) => [Math.sin(seed * 9301 + i * 49297) % 1, v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

export function SearchBox({ initial = '', autoFocus = false, large = false }) {
  const [q, setQ] = useState(initial);
  const ref = useRef();
  useEffect(() => { if (autoFocus && ref.current) focusEl(ref.current); }, []);
  return html`<form class=${cls('search-box', large && 'large')} role="search"
    onSubmit=${(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(q.trim())}`); }}>
    <${Icon} name="search" size=${18} />
    <input ref=${ref} type="search" placeholder="Search" aria-label="Search characters" value=${q}
      onInput=${(e) => { setQ(e.target.value); if (large) navigate(`/search?q=${encodeURIComponent(e.target.value)}`, { replace: true }); }} />
  </form>`;
}

export function HomePage() {
  const s = useStore();
  const [cat, setCat] = useState('All');
  const chars = s.characters.filter((c) => (c.visibility || 'public') === 'public' || !c.builtin);
  const name = s.profile.display_name || s.profile.username;
  // "For you": characters you talked to recently first, then a daily mix of the rest.
  const recentIds = [];
  for (const c of s.chats) {
    for (const id of c.member_ids || []) if (!recentIds.includes(id) && charById(id)) recentIds.push(id);
  }
  const recent = recentIds.slice(0, 4).map(charById);
  const forYou = [...recent, ...shuffleDaily(chars.filter((c) => !recent.includes(c)))].slice(0, 14);
  const featured = [...chars].filter((c) => c.builtin).sort((a, b) => (b.likes || 0) - (a.likes || 0) || b.interactions - a.interactions).slice(0, 12);
  const mine = s.characters.filter((c) => !c.builtin);
  const tags = ['All', ...Array.from(new Set(chars.flatMap((c) => c.tags || []))).sort()];
  const shown = cat === 'All' ? chars : chars.filter((c) => (c.tags || []).includes(cat));
  const suggestions = SUGGESTIONS.filter((x) => charById(x.id));

  return html`<div class="page home">
    <header class="home-head">
      <div class="welcome">
        <div class="welcome-sub">Welcome back,</div>
        <div class="welcome-name"><${Avatar} src=${s.profile.avatar} name=${name} size=${30} /><span>${name}</span></div>
      </div>
      <${SearchBox} />
    </header>

    <${Carousel} title="For you" items=${forYou} render=${(c) => html`<${CharacterCard} key=${c.id} c=${c} />`} />

    ${suggestions.length > 0 && html`<section class="section">
      <div class="section-head"><h2>Try these</h2></div>
      <div class="suggestions">
        ${suggestions.map((x) => {
          const c = charById(x.id);
          return html`<button class="suggestion" key=${x.id} onClick=${() => openCharacter(x.id)}>
            <${Avatar} src=${c.avatar} name=${c.name} size=${44} round=${false} />
            <span class="suggestion-text"><span class="suggestion-title">${x.title}</span><span class="suggestion-sub">${x.sub}</span></span>
            <${Icon} name="chevron-right" size=${18} class="suggestion-arrow" />
          </button>`;
        })}
      </div>
    </section>`}

    <${Carousel} title="Featured" items=${featured} render=${(c) => html`<${CharacterCard} key=${c.id} c=${c} />`} />

    ${mine.length > 0 && html`<${Carousel} title="Your characters" items=${mine}
      action=${html`<a class="link-btn" href="/profile" onClick=${(e) => link(e, '/profile')}>See all</a>`}
      render=${(c) => html`<${CharacterCard} key=${c.id} c=${c} />`} />`}

    <section class="section">
      <div class="section-head"><h2>Explore by category</h2></div>
      <div class="chips" role="tablist" aria-label="Categories">
        ${tags.map((t) => html`<button role="tab" key=${t} aria-selected=${t === cat ? 'true' : 'false'} class=${cls('chip', t === cat && 'active')}
          onClick=${() => setCat(t)}>${t}</button>`)}
      </div>
      <div class="card-grid">
        ${shown.map((c) => html`<${CharacterCard} key=${c.id} c=${c} />`)}
        <a class="char-card create-card" href="/create" onClick=${(e) => link(e, '/create')}>
          <div class="create-card-icon"><${Icon} name="plus" size=${28} /></div>
          <div class="char-card-body"><div class="char-card-name">Create a character</div>
            <div class="char-card-desc">Design a personality, a greeting and a story, then start chatting.</div></div>
        </a>
      </div>
    </section>
  </div>`;
}

export function SearchPage({ q }) {
  const s = useStore();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (text) => terms.every((t) => text.toLowerCase().includes(t));
  const chars = terms.length
    ? s.characters.filter((c) => match([c.name, c.tagline, c.description, c.tags.join(' '), c.creator].join(' ')))
      .sort((a, b) => (b.name.toLowerCase().includes(terms[0]) - a.name.toLowerCase().includes(terms[0])) || b.interactions - a.interactions)
    : [];
  const chats = terms.length
    ? s.chats.filter((c) => c.turn_count && match([c.title || '', (c.member_ids || []).map((id) => (charById(id) || {}).name || '').join(' '), c.last_message || ''].join(' ')))
    : [];
  return html`<div class="page search-page">
    <header class="search-head"><${SearchBox} initial=${q} autoFocus=${true} large=${true} /></header>
    ${!terms.length && html`<section class="section"><div class="section-head"><h2>All characters</h2></div>
      <div class="card-grid">${s.characters.map((c) => html`<${CharacterCard} key=${c.id} c=${c} />`)}</div></section>`}
    ${terms.length > 0 && html`<section class="section">
      <div class="section-head"><h2>Characters</h2><span class="muted">${chars.length}</span></div>
      ${chars.length ? html`<div class="card-grid">${chars.map((c) => html`<${CharacterCard} key=${c.id} c=${c} />`)}</div>`
        : html`<${EmptyState} icon="search" title="No characters found" body="Try another name or tag, or create this character yourself."
            action=${html`<button class="btn primary" onClick=${() => navigate('/create')}>Create a character</button>`} />`}
    </section>`}
    ${chats.length > 0 && html`<section class="section">
      <div class="section-head"><h2>Chats</h2><span class="muted">${chats.length}</span></div>
      <div class="list">
        ${chats.map((c) => {
          const m = charById((c.member_ids || [])[0]) || {};
          return html`<a class="list-row" href=${`/chat/${c.id}`} onClick=${(e) => link(e, `/chat/${c.id}`)}>
            <${Avatar} src=${m.avatar} name=${m.name || '?'} size=${40} />
            <span class="list-main"><span class="list-title">${c.title || (c.member_ids || []).map((id) => (charById(id) || {}).name).join(', ')}</span>
              <span class="list-sub">${stripMarkdown(c.last_message).slice(0, 140)}</span></span>
            <span class="list-meta">${timeAgo(c.updated_at)}</span>
          </a>`;
        })}
      </div>
    </section>`}
  </div>`;
}
