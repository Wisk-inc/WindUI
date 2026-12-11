// Chat page: messages with swipeable alternatives, streaming, and the chat settings panel.
import {
  html, Component, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, useStore, store, setStore, navigate, link, api,
  streamEvents, toast, toastError, confirmDialog, refreshChats, refreshCharacters, refreshPersonas, charById, cls,
  compactNumber, timeAgo, copyText, stripMarkdown, savePrefs, download, plural, openModal, closeModal, env, onRoot, findInApp, focusEl, revealInApp
} from '../lib.js';
import { Icon, Avatar, Menu, Sheet, TypingDots, Toggle, Slider, Spinner, EmptyState, ImagePicker, Field, useMediaUrl } from '../ui.js';
import { renderMarkdown } from '../md.js';
import { speak, stopSpeaking, isSpeaking, ttsSupported, sttSupported, getVoices, listenOnce, stopListening } from '../voice.js';
import { PersonaEditor } from './profile.js';

// ------------------------------------------------------------ navigation
export async function openCharacter(id, { fresh = false, replace = false } = {}) {
  if (!fresh) {
    const existing = store.chats.find((c) => (c.member_ids || []).length === 1 && c.member_ids[0] === id);
    if (existing) return navigate(`/chat/${existing.id}`, { replace });
  }
  return startNewChat(id, { replace });
}

export async function startNewChat(charId, { replace = false, personaId } = {}) {
  try {
    const b = await api('/api/chats', { method: 'POST', body: { character_id: charId, persona_id: personaId } });
    await refreshChats();
    navigate(`/chat/${b.chat.id}`, { replace });
  } catch (e) {
    toastError(e);
  }
}

// ------------------------------------------------------------- helpers
function primary(turn) {
  const c = turn.candidates || [];
  return c[Math.min(turn.primary_idx || 0, c.length - 1)] || { content: '', reasoning: '' };
}

function replaceTurn(bundle, turn) {
  if (!bundle || !turn) return bundle;
  const turns = bundle.turns.some((t) => t.id === turn.id)
    ? bundle.turns.map((t) => (t.id === turn.id ? turn : t))
    : [...bundle.turns, turn].sort((a, b) => a.seq - b.seq);
  return { ...bundle, turns };
}

function useAutoResize(ref, value) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 220) + 'px';
  }, [value]);
}

const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

// ------------------------------------------------------------- message
const DOWN_REASONS = ['Boring', 'Repetitive', 'Bad memory', 'Too short', 'Too long', 'Not true', 'Out of character', 'Ends chat early'];

/** Thumbs up / down for the latest reply. Thumbs down optionally asks why. */
function Thumbs({ value, reason, onRate }) {
  const [ask, setAsk] = useState(false);
  const up = value > 0;
  const down = value < 0;
  return html`<div class="thumbs" role="group" aria-label="Rate this reply">
    <button type="button" class=${cls('icon-btn small', up && 'on')} aria-pressed=${up ? 'true' : 'false'} aria-label="Good reply" title="Good reply"
      onClick=${() => { setAsk(false); onRate(up ? 0 : 1); }}><${Icon} name="thumbs-up" size=${16} /></button>
    <button type="button" class=${cls('icon-btn small', down && 'on')} aria-pressed=${down ? 'true' : 'false'} aria-label="Bad reply" title="Bad reply"
      onClick=${() => { if (down) { onRate(0); setAsk(false); } else { onRate(-1); setAsk(true); } }}><${Icon} name="thumbs-down" size=${16} /></button>
    ${ask && html`<div class="reason-pop" role="dialog" aria-label="What was wrong?">
      <div class="reason-head"><span>What was wrong?</span>
        <button type="button" class="icon-btn small" aria-label="Close" onClick=${() => setAsk(false)}><${Icon} name="x" size=${14} /></button></div>
      <div class="chips wrap">${DOWN_REASONS.map((r) => html`<button type="button" class=${cls('chip small', reason === r && 'active')}
        onClick=${() => { onRate(-1, r); setAsk(false); }}>${r}</button>`)}</div>
    </div>`}
  </div>`;
}

function Reasoning({ text, live, seconds }) {
  const [open, setOpen] = useState(false);
  if (!text && !live) return null;
  const label = live && !seconds ? 'Thinking…' : `Thought${seconds ? ` for ${Math.max(1, Math.round(seconds))}s` : ''}`;
  return html`<div class=${cls('reasoning', (open || live) && 'open')}>
    <button type="button" class="reasoning-toggle" onClick=${() => setOpen(!open)} aria-expanded=${open ? 'true' : 'false'}>
      <${Icon} name="brain" size=${14} /><span>${label}</span><${Icon} name=${open ? 'chevron-up' : 'chevron-down'} size=${14} />
    </button>
    ${(open || live) && html`<div class="reasoning-body">${text}</div>`}
  </div>`;
}

class Message extends Component {
  shouldComponentUpdate(next) {
    const p = this.props;
    return p.turn !== next.turn || p.streaming !== next.streaming || p.isLast !== next.isLast || p.isLastChar !== next.isLastChar
      || p.editing !== next.editing || p.busy !== next.busy || p.speakingId !== next.speakingId || p.layout !== next.layout
      || p.showReasoning !== next.showReasoning || p.character !== next.character || p.userName !== next.userName;
  }

  render({ turn, character, userName, userAvatar, streaming, isLastChar, isLast, editing, busy, actions, speakingId, layout, showReasoning }) {
    const isUser = turn.author === 'user';
    const cand = primary(turn);
    const content = streaming ? streaming.content : cand.content;
    const reasoning = streaming ? streaming.reasoning : cand.reasoning;
    const total = (turn.candidates || []).length;
    const idx = Math.min(turn.primary_idx || 0, total - 1);
    const meta = cand.meta || {};
    const name = isUser ? userName : (character ? character.name : 'Character');
    const thinkingNow = streaming && !streaming.content && streaming.mode !== 'continue';
    const speaking = speakingId === cand.id;

    const items = isUser ? [
      { label: 'Copy', icon: 'copy', onClick: () => copyText(content) },
      { label: 'Edit', icon: 'pencil', onClick: () => actions.edit(turn, idx), disabled: busy },
      { label: 'Rewind', icon: 'rotate-ccw', onClick: () => actions.rewind(turn), disabled: busy || isLast },
      { label: turn.pinned ? 'Unpin' : 'Pin', icon: turn.pinned ? 'pin-off' : 'pin', onClick: () => actions.pin(turn) },
      { label: 'Start new chat from here', icon: 'split', onClick: () => actions.branch(turn) },
      '-',
      { label: 'Delete', icon: 'trash-2', danger: true, onClick: () => actions.remove(turn), disabled: busy },
    ] : [
      ttsSupported && { label: speaking ? 'Stop voice' : 'Play voice', icon: speaking ? 'volume-x' : 'volume-2', onClick: () => actions.speak(cand, character) },
      { label: 'Copy', icon: 'copy', onClick: () => copyText(content) },
      { label: 'Edit', icon: 'pencil', onClick: () => actions.edit(turn, idx), disabled: busy },
      isLastChar && { label: 'Keep writing this message', icon: 'fast-forward', onClick: () => actions.cont(turn), disabled: busy },
      { label: 'Rewind', icon: 'rotate-ccw', onClick: () => actions.rewind(turn), disabled: busy || isLast },
      { label: turn.pinned ? 'Unpin' : 'Pin', icon: turn.pinned ? 'pin-off' : 'pin', onClick: () => actions.pin(turn) },
      { label: 'Start new chat from here', icon: 'split', onClick: () => actions.branch(turn) },
      '-',
      total > 1 && { label: 'Delete this version', icon: 'x', onClick: () => actions.removeCandidate(turn, idx), disabled: busy },
      { label: 'Delete', icon: 'trash-2', danger: true, onClick: () => actions.remove(turn), disabled: busy },
    ];

    return html`<div class=${cls('msg', isUser ? 'user' : 'char', layout === 'stacked' && 'stacked', turn.pinned && 'pinned')} id=${`turn-${turn.id}`}>
      ${(!isUser || layout === 'stacked') && html`<div class="msg-avatar">${isUser
        ? html`<${Avatar} src=${userAvatar} name=${userName} size=${34} />`
        : html`<${Avatar} src=${character && character.avatar} name=${name} size=${34} />`}</div>`}
      <div class="msg-main">
        <div class="msg-head">
          <span class="msg-name">${name}</span>
          ${!isUser && html`<span class="ai-badge">AI</span>`}
          ${turn.pinned && html`<span class="pin-badge" title="Pinned: always remembered"><${Icon} name="pin" size=${12} /></span>`}
          ${cand.edited && html`<span class="edited">(edited)</span>`}
        </div>
        ${!isUser && showReasoning && html`<${Reasoning} text=${reasoning} live=${!!streaming && !!reasoning && !streaming.content}
          seconds=${!streaming && meta.seconds && reasoning ? meta.seconds : 0} />`}
        ${editing
          ? html`<${MessageEditor} initial=${editing.text} onCancel=${actions.cancelEdit}
              onSave=${(text, regen) => actions.saveEdit(turn, editing.idx, text, regen)} canRegen=${isUser && isLast} />`
          : html`<div class="bubble">
              ${content ? html`<div class="md" dangerouslySetInnerHTML=${{ __html: renderMarkdown(content) }}></div>`
                : streaming ? (thinkingNow && reasoning ? html`<span class="muted small">Thinking…</span>` : html`<${TypingDots} />`)
                  : reasoning ? html`<span class="muted small">The reply ran out of room while thinking. Choose “Keep writing this message” in the message menu, or swipe for a new reply.</span>` : null}
              ${streaming && content && html`<span class="caret"></span>`}
            </div>`}
        ${!editing && html`<div class=${cls('msg-foot', isLastChar && !isUser && 'latest')}>
          ${!isUser && isLastChar && html`<div class="swipe" role="group" aria-label="Alternative replies">
            <button type="button" class="icon-btn small" aria-label="Previous reply" title="Previous reply" disabled=${busy || idx <= 0}
              onClick=${() => actions.swipe(turn, idx - 1)}><${Icon} name="chevron-left" size=${18} /></button>
            <span class="swipe-count" aria-live="polite">${idx + 1}/${total}</span>
            <button type="button" class="icon-btn small" aria-label=${idx >= total - 1 ? 'Generate another reply' : 'Next reply'}
              title=${idx >= total - 1 ? 'Generate another reply' : 'Next reply'} disabled=${busy}
              onClick=${() => (idx >= total - 1 ? actions.regenerate(turn) : actions.swipe(turn, idx + 1))}><${Icon} name="chevron-right" size=${18} /></button>
          </div>`}
          ${!isUser && isLastChar && !streaming && html`<${Thumbs} value=${cand.rating || 0} reason=${meta.rating_reason}
            onRate=${(r, reason) => actions.rate(turn, idx, r, reason)} />`}
          <div class="msg-tools">
            ${!isUser && ttsSupported && html`<button type="button" class=${cls('icon-btn small', speaking && 'on')} aria-label=${speaking ? 'Stop voice' : 'Play voice'}
              title=${speaking ? 'Stop voice' : 'Play voice'} onClick=${() => actions.speak(cand, character)}>
              <${Icon} name=${speaking ? 'volume-x' : 'volume-2'} size=${16} /></button>`}
            <${Menu} items=${items} label="Message options" size=${16} buttonClass="icon-btn small" up=${isLast} />
          </div>
          ${!isUser && meta.tps && html`<span class="msg-meta" title=${`${meta.tokens} tokens in ${meta.seconds}s`}>${meta.tps} tok/s</span>`}
          ${!isUser && isLast && !streaming && !busy && html`<button type="button" class="chip small continue-chip" onClick=${actions.goOn}
            title=${`Let ${name} keep going without a reply from you`}>Continue<${Icon} name="arrow-right" size=${14} /></button>`}
        </div>`}
      </div>
    </div>`;
  }
}

function MessageEditor({ initial, onCancel, onSave, canRegen }) {
  const [text, setText] = useState(initial);
  const ref = useRef();
  useAutoResize(ref, text);
  useEffect(() => { focusEl(ref.current); ref.current.setSelectionRange(text.length, text.length); }, []);
  return html`<div class="msg-editor">
    <textarea ref=${ref} class="input" value=${text} onInput=${(e) => setText(e.target.value)}
      onKeyDown=${(e) => { if (e.key === 'Escape') onCancel(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSave(text, false); }}></textarea>
    <div class="msg-editor-actions">
      <button class="btn ghost small" onClick=${onCancel}>Cancel</button>
      ${canRegen && html`<button class="btn ghost small" disabled=${!text.trim()} onClick=${() => onSave(text, true)}>Save & regenerate</button>`}
      <button class="btn primary small" disabled=${!text.trim()} onClick=${() => onSave(text, false)}>Save</button>
    </div>
  </div>`;
}

// ----------------------------------------------------------------- page
function ChatColumn({ background, dim, children }) {
  const url = useMediaUrl(background || '');
  const style = url ? `--chat-bg:url("${url}");--chat-dim:${dim}` : '';
  return html`<div class="chat-col" style=${style} data-bg=${url ? '1' : '0'}>${children}</div>`;
}

export function ChatPage({ chatId }) {
  const s = useStore();
  const [bundle, setBundle] = useState(null);
  const [error, setError] = useState(null);
  const [gen, setGen] = useState(null);
  const [panel, setPanel] = useState(null);
  const [editing, setEditing] = useState(null);
  const [input, setInput] = useState('');
  const [call, setCall] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const abortRef = useRef(null);
  const scrollRef = useRef();
  const stick = useRef(true);
  const inputRef = useRef();
  const genRef = useRef(null);
  const rafRef = useRef(0);
  const autoRef = useRef(false);
  const bundleRef = useRef(null);
  const callRef = useRef(false);
  bundleRef.current = bundle;
  callRef.current = call;
  const busy = !!gen;
  useAutoResize(inputRef, input);

  const reload = useCallback(async () => {
    try {
      const b = await api(`/api/chats/${chatId}`);
      setBundle(b);
      return b;
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, [chatId]);

  // ------------------------------------------------------------ streaming
  const flush = () => {
    rafRef.current = 0;
    if (genRef.current) setGen({ ...genRef.current });
  };

  const runStream = async (path, { body, method = 'POST' } = {}) => {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let local = null;
    let finished = null;
    try {
      await streamEvents(path, {
        body, method, signal: ctrl.signal,
        onEvent: (ev, data) => {
          if (ev === 'start') {
            const g = data.generation;
            local = { id: g.id, turnId: g.turn_id, candidateId: g.candidate_id, mode: g.mode, content: g.content || '', reasoning: g.reasoning || '' };
            genRef.current = local;
            if (data.user_turn || data.turn) {
              setBundle((b) => replaceTurn(replaceTurn(b, data.user_turn), data.turn));
            }
            stick.current = true;
            setGen({ ...local });
          } else if (ev === 'delta' && local) {
            if (data.content) local.content += data.content;
            if (data.reasoning) local.reasoning += data.reasoning;
            if (local.mode === 'impersonate') setInput(local.content);
            else if (!rafRef.current) rafRef.current = requestAnimationFrame(flush);
          } else if (ev === 'done' || ev === 'error') {
            finished = data;
            if (local && local.mode === 'impersonate') setInput((data.content || local.content).trim());
            if (data.turn) setBundle((b) => replaceTurn(b, data.turn));
            if (ev === 'error') toastError(data.error || 'Generation failed');
          }
        },
      });
    } catch (e) {
      if (e.name !== 'AbortError') toastError(e);
    } finally {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      abortRef.current = null;
      genRef.current = null;
      setGen(null);
    }
    if (!finished || !finished.turn || finished.error || (local && local.mode !== 'impersonate' && !finished.candidate)) await reload();
    refreshChats();
    if (finished && finished.candidate && !finished.error) {
      refreshCharacters();
      if ((store.prefs.autoplay_voice || callRef.current) && finished.candidate.content) {
        const chars = (bundleRef.current && bundleRef.current.characters) || [];
        const ch = chars.find((c) => c.id === (finished.turn || {}).character_id) || chars[0] || null;
        await speakCandidate(finished.candidate, ch);
      }
    }
    return finished;
  };

  const stop = async () => {
    const g = genRef.current;
    if (g) await api(`/api/generations/${g.id}/stop`, { method: 'POST' }).catch(() => {});
    autoRef.current = false;
    setAutoPlay(false);
  };

  // --------------------------------------------------------------- load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const b = await reload();
      if (!b || cancelled) return;
      if (b.active_generation) {
        runStream(`/api/generations/${b.active_generation.id}/events`, { method: 'GET' });
      } else if (!b.turns.length && b.characters.length === 1 && b.characters[0].dynamic_greeting && store.status.ready) {
        runStream(`/api/chats/${chatId}/greet`, { body: {} });
      }
    })();
    return () => {
      cancelled = true;
      if (abortRef.current) abortRef.current.abort();
      stopSpeaking();
      stopListening();
    };
  }, [chatId]);

  // autoscroll: follow new text until the reader scrolls up. Growing content alone never stops it, since a
  // scroll event can arrive after new messages are in the page but before this effect has scrolled to them.
  const [atBottom, setAtBottom] = useState(true);
  const lastTop = useRef(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  });
  const onScroll = () => {
    const el = scrollRef.current;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) stick.current = true;
    else if (el.scrollTop < lastTop.current - 2) stick.current = false;
    lastTop.current = el.scrollTop;
    if (stick.current !== atBottom) setAtBottom(stick.current);
  };
  const jumpToLatest = () => {
    const el = scrollRef.current;
    stick.current = true;
    setAtBottom(true);
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  // keyboard swipes (left/right arrows) on the latest reply
  useEffect(() => onRoot('keydown', (e) => {
    const target = (e.composedPath && e.composedPath()[0]) || e.target;
    if (busy || editing || store.modal || panel) return;
    if (target && target.closest && target.closest('input, textarea, select, [contenteditable]') && target !== inputRef.current) return;
    if (target === inputRef.current && input) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const last = bundle && [...bundle.turns].reverse().find((t) => t.author === 'char');
    if (!last || bundle.turns[bundle.turns.length - 1].id !== last.id) return;
    const idx = last.primary_idx;
    e.preventDefault();
    if (e.key === 'ArrowLeft' && idx > 0) actions.swipe(last, idx - 1);
    if (e.key === 'ArrowRight') {
      if (idx >= last.candidates.length - 1) actions.regenerate(last);
      else actions.swipe(last, idx + 1);
    }
  }));

  // ------------------------------------------------------------- actions
  const send = async (textArg, speakerId) => {
    const text = (textArg !== undefined ? textArg : input).trim();
    if (busy) return null;
    if (!store.status.ready) {
      toast('The model is still loading. Please wait a moment.', 'error');
      return null;
    }
    if (textArg === undefined) setInput('');
    stick.current = true;
    return runStream(`/api/chats/${chatId}/messages`, { body: { text, speaker_id: speakerId } });
  };

  const speakCandidate = async (cand, character) => {
    if (isSpeaking(cand.id)) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(cand.id);
    await speak(cand.content, (character && character.voice) || {}, cand.id);
    setSpeakingId((cur) => (cur === cand.id ? null : cur));
  };

  const actions = {
    speak: speakCandidate,
    swipe: async (turn, idx) => {
      setBundle((b) => replaceTurn(b, { ...turn, primary_idx: idx }));
      try { await api(`/api/turns/${turn.id}`, { method: 'PATCH', body: { primary_idx: idx } }); } catch (e) { toastError(e); reload(); }
    },
    regenerate: (turn) => {
      if (!store.status.ready) return toast('The model is still loading.', 'error');
      runStream(`/api/turns/${turn.id}/regenerate`);
    },
    cont: (turn) => {
      if (!store.status.ready) return toast('The model is still loading.', 'error');
      runStream(`/api/turns/${turn.id}/continue`);
    },
    goOn: () => send(''),
    rate: async (turn, idx, rating, reason) => {
      const optimistic = { ...turn, candidates: turn.candidates.map((c, i) => (i === idx ? { ...c, rating, meta: { ...(c.meta || {}), rating_reason: reason || '' } } : c)) };
      setBundle((b) => replaceTurn(b, optimistic));
      try {
        const t = await api(`/api/turns/${turn.id}/rate`, { method: 'POST', body: { candidate_idx: idx, rating, reason: reason || '' } });
        setBundle((b) => replaceTurn(b, t));
        if (reason) toast('Thanks for the feedback');
      } catch (e) { toastError(e); reload(); }
    },
    pin: async (turn) => {
      try {
        const t = await api(`/api/turns/${turn.id}/pin`, { method: 'POST', body: { pinned: !turn.pinned } });
        setBundle((b) => replaceTurn(b, t));
        toast(t.pinned ? 'Pinned. The character will always remember this message.' : 'Unpinned');
      } catch (e) { toastError(e); }
    },
    edit: (turn, idx) => setEditing({ turnId: turn.id, idx, text: turn.candidates[idx].content }),
    cancelEdit: () => setEditing(null),
    saveEdit: async (turn, idx, text, regen) => {
      try {
        const t = await api(`/api/turns/${turn.id}`, { method: 'PATCH', body: { content: text, candidate_idx: idx } });
        setBundle((b) => replaceTurn(b, t));
        setEditing(null);
        if (regen) {
          const b = await api(`/api/turns/${turn.id}/rewind`, { method: 'POST' });
          setBundle(b);
          send('', undefined);
        }
      } catch (e) { toastError(e); }
    },
    rewind: async (turn) => {
      if (!(await confirmDialog({ title: 'Rewind to this message?', body: 'Every message after this one will be deleted. This cannot be undone.', confirm: 'Rewind', danger: true }))) return;
      try { const b = await api(`/api/turns/${turn.id}/rewind`, { method: 'POST' }); setBundle(b); toast(`Rewound: ${plural(b.deleted, 'message')} removed`); } catch (e) { toastError(e); }
    },
    remove: async (turn) => {
      try { setBundle(await api(`/api/turns/${turn.id}`, { method: 'DELETE' })); refreshChats(); } catch (e) { toastError(e); }
    },
    removeCandidate: async (turn, idx) => {
      try { setBundle(await api(`/api/turns/${turn.id}/candidates/${idx}`, { method: 'DELETE' })); } catch (e) { toastError(e); }
    },
    branch: async (turn) => {
      try {
        const b = await api(`/api/turns/${turn.id}/branch`, { method: 'POST' });
        await refreshChats();
        navigate(`/chat/${b.chat.id}`);
        toast('Started a new chat from this point');
      } catch (e) { toastError(e); }
    },
  };

  const impersonate = () => {
    if (!store.status.ready) return toast('The model is still loading.', 'error');
    runStream(`/api/chats/${chatId}/impersonate`);
  };

  // Wrap the selection in *asterisks* (an action), or insert a pair with the caret between them.
  const insertAction = () => {
    const el = inputRef.current;
    if (!el) return;
    const a = el.selectionStart ?? input.length;
    const b = el.selectionEnd ?? input.length;
    const next = `${input.slice(0, a)}*${input.slice(a, b)}*${input.slice(b)}`;
    setInput(next);
    requestAnimationFrame(() => {
      focusEl(el);
      const pos = a === b ? a + 1 : b + 2;
      el.setSelectionRange(pos, pos);
    });
  };

  // group chat: let characters keep talking to each other
  const runAuto = async () => {
    autoRef.current = true;
    setAutoPlay(true);
    let guard = 0;
    while (autoRef.current && guard++ < 20) {
      const b = bundleRef.current;
      const members = (b && b.characters) || [];
      const last = b && [...b.turns].reverse().find((t) => t.author === 'char');
      const nextChar = members.length > 1 ? members[(members.findIndex((m) => m.id === (last || {}).character_id) + 1) % members.length] : members[0];
      const r = await send('', nextChar && nextChar.id);
      if (!r || r.error) break;
      await new Promise((res) => setTimeout(res, 400));
    }
    autoRef.current = false;
    setAutoPlay(false);
  };

  // ------------------------------------------------------------- render
  if (error) return html`<div class="page-center"><${EmptyState} icon="triangle-alert" title="Chat not found" body=${error}
    action=${html`<button class="btn primary" onClick=${() => navigate('/')}>Go home</button>`} /></div>`;
  if (!bundle) return html`<div class="page-center"><${Spinner} size=${28} /></div>`;

  const { chat, characters, persona, turns } = bundle;
  const main = characters[0] || { name: 'Character' };
  const group = characters.length > 1;
  const byId = Object.fromEntries(characters.map((c) => [c.id, c]));
  const userName = persona ? persona.name : (s.profile.display_name || (s.profile.username !== 'user' ? s.profile.username : 'You'));
  const userAvatar = persona ? persona.avatar : s.profile.avatar;
  const lastCharIdx = (() => { for (let i = turns.length - 1; i >= 0; i--) if (turns[i].author === 'char') return i; return -1; })();
  const layout = s.prefs.chat_layout || 'classic';
  const dim = (chat.settings && chat.settings.background_dim) ?? 0.55;
  const title = chat.title || (group ? characters.map((c) => c.name).join(', ') : main.name);
  const ready = s.status.ready;

  return html`<div class=${cls('chat-page', panel && 'panel-open')}>
    <${ChatColumn} background=${chat.background} dim=${dim}>
      <header class="chat-head">
        <button class="chat-head-who" onClick=${() => setPanel('main')} aria-label="Open chat menu">
          ${group ? html`<span class="avatar-stack">${characters.slice(0, 3).map((c) => html`<${Avatar} src=${c.avatar} name=${c.name} size=${30} />`)}
              ${characters.length > 3 && html`<span class="avatar-more">+${characters.length - 3}</span>`}</span>`
            : html`<${Avatar} src=${main.avatar} name=${main.name} size=${36} />`}
          <span class="chat-head-text">
            <span class="chat-head-name">${title}</span>
            <span class="chat-head-sub">${group ? `${characters.length} characters` : `By @${main.creator || 'you'}`}</span>
          </span>
        </button>
        <div class="chat-head-actions">
          <button class="icon-btn" title="Memory" aria-label="Memory" onClick=${() => setPanel(panel === 'memory' ? null : 'memory')}>
            <${Icon} name="notebook-pen" size=${19} /></button>
          ${ttsSupported && html`<button class="icon-btn" title="Voice call" aria-label="Voice call" onClick=${() => setCall(true)} disabled=${!ready}>
            <${Icon} name="phone" size=${19} /></button>`}
          <button class="icon-btn" title="Chat menu" aria-label="Chat menu" onClick=${() => setPanel(panel && panel !== 'memory' ? null : 'main')}>
            <${Icon} name="ellipsis" size=${20} /></button>
        </div>
      </header>

      <div class="messages" ref=${scrollRef} onScroll=${onScroll} role="log" aria-live="polite" aria-label="Messages">
        <div class="messages-inner">
          <div class="chat-intro">
            ${group ? html`<div class="avatar-stack big">${characters.map((c) => html`<${Avatar} src=${c.avatar} name=${c.name} size=${64} />`)}</div>`
              : html`<${Avatar} src=${main.avatar} name=${main.name} size=${72} />`}
            <div class="chat-intro-name">${title}</div>
            ${!group && main.tagline && html`<div class="chat-intro-tagline">${main.tagline}</div>`}
            <div class="chat-intro-by">${group ? 'Group chat' : html`By <a href=${`/character/${main.id}`} onClick=${(e) => link(e, `/character/${main.id}`)}>@${main.creator || 'you'}</a>`}</div>
            ${chat.scenario && html`<div class="chat-intro-scenario"><${Icon} name="theater" size=${14} /> ${chat.scenario}</div>`}
          </div>
          ${turns.map((t, i) => html`<${Message} key=${t.id} turn=${t} character=${byId[t.character_id] || main}
            userName=${userName} userAvatar=${userAvatar} layout=${layout} showReasoning=${s.prefs.show_reasoning !== false}
            streaming=${gen && gen.turnId === t.id && gen.mode !== 'impersonate' ? gen : null}
            isLastChar=${i === lastCharIdx} isLast=${i === turns.length - 1} busy=${busy}
            editing=${editing && editing.turnId === t.id ? editing : null} actions=${actions} speakingId=${speakingId} />`)}
          ${!turns.length && !gen && html`<div class="chat-empty muted">Say hello to start the conversation.</div>`}
        </div>
      </div>
      <footer class="composer-wrap">
        ${!atBottom && html`<button class="jump-btn" aria-label="Jump to latest message" title="Jump to latest" onClick=${jumpToLatest}>
          <${Icon} name="chevron-down" size=${20} /></button>`}
        ${!ready && html`<div class="banner"><${Spinner} size=${14} /> The model is loading. You can type now and send once it's ready.</div>`}
        ${group && html`<div class="group-bar">
          <span class="muted small">Respond as:</span>
          ${characters.map((c) => html`<button class="chip small" disabled=${busy || !ready} title=${`Let ${c.name} respond`}
            onClick=${() => send(undefined, c.id)}><${Avatar} src=${c.avatar} name=${c.name} size=${18} />${c.name.split(' ')[0]}</button>`)}
          ${autoPlay ? html`<button class="chip small active" onClick=${stop}><${Icon} name="pause" size=${14} />Stop</button>`
            : html`<button class="chip small" disabled=${busy || !ready} onClick=${runAuto} title="Characters keep talking to each other">
              <${Icon} name="play" size=${14} />Auto</button>`}
        </div>`}
        <div class="composer">
          <textarea ref=${inputRef} rows="1" class="composer-input" value=${input} placeholder=${`Message ${group ? 'the group' : main.name}...`}
            aria-label="Message" onInput=${(e) => setInput(e.target.value)}
            onKeyDown=${(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && (s.prefs.enter_to_send !== false) && !coarse) {
                e.preventDefault();
                if (!busy && input.trim()) send();
              }
            }}></textarea>
          <div class="composer-actions">
            <button class="icon-btn" title="Add an action: *like this*" aria-label="Insert action asterisks" onClick=${insertAction}>
              <${Icon} name="asterisk" size=${18} /></button>
            <button class="icon-btn" title="Suggest a reply for me" aria-label="Suggest a reply" disabled=${busy || !ready} onClick=${impersonate}>
              <${Icon} name="wand-sparkles" size=${18} /></button>
            ${busy ? html`<button class="send-btn stop" title="Stop" aria-label="Stop generating" onClick=${stop}><${Icon} name="square" size=${14} fill="currentColor" /></button>`
              : html`<button class="send-btn" title="Send" aria-label="Send message" disabled=${!input.trim()} onClick=${() => send()}><${Icon} name="arrow-up" size=${18} stroke=${2.5} /></button>`}
          </div>
        </div>
        <div class="disclaimer">This is an AI character, not a real person. Treat everything it says as fiction.</div>
      </footer>
    <//>

    <${ChatPanel} view=${panel} setView=${setPanel} bundle=${bundle} setBundle=${setBundle} reload=${reload} busy=${busy} />
    ${call && html`<${CallOverlay} character=${main} onClose=${() => { setCall(false); stopSpeaking(); stopListening(); }}
      send=${send} busy=${busy} gen=${gen} stop=${stop} />`}
  </div>`;
}

// ------------------------------------------------------------ chat panel
function PanelItem({ icon, label, value, onClick, danger }) {
  return html`<button type="button" class=${cls('panel-item', danger && 'danger')} onClick=${onClick}>
    <${Icon} name=${icon} size=${19} /><span class="panel-item-label">${label}</span>
    ${value !== undefined && html`<span class="panel-item-value">${value}</span>`}
    ${!danger && html`<${Icon} name="chevron-right" size=${16} class="panel-item-arrow" />`}
  </button>`;
}

function ChatPanel({ view, setView, bundle, setBundle, reload, busy }) {
  const s = useStore();
  const { chat, characters, persona, turns } = bundle;
  const main = characters[0] || {};
  const group = characters.length > 1;
  const patchChat = async (body, msg) => {
    try {
      const b = await api(`/api/chats/${chat.id}`, { method: 'PATCH', body });
      setBundle(b);
      if (msg) toast(msg);
      refreshChats();
      return b;
    } catch (e) { toastError(e); return null; }
  };
  const titles = { main: group ? 'Group chat' : 'Chat', history: 'History', pinned: 'Pinned', persona: 'Persona',
    memory: 'Memory', style: 'Style', voice: 'Voice', customize: 'Customize', generation: 'Generation settings',
    members: 'Characters', scenario: 'Scenario' };
  const back = view && view !== 'main' ? () => setView('main') : null;
  const pinnedCount = turns.filter((t) => t.pinned).length;
  const style = s.styles[chat.style] || { label: 'Balanced' };

  const newChat = async () => {
    if (group) {
      const b = await api('/api/chats', { method: 'POST', body: { character_ids: chat.member_ids, persona_id: chat.persona_id, style: chat.style } });
      await refreshChats();
      navigate(`/chat/${b.chat.id}`);
    } else {
      startNewChat(main.id, { personaId: chat.persona_id });
    }
  };
  const del = async () => {
    if (!(await confirmDialog({ title: 'Delete this chat?', body: 'The conversation will be permanently deleted.', confirm: 'Delete', danger: true }))) return;
    try {
      await api(`/api/chats/${chat.id}`, { method: 'DELETE' });
      await refreshChats();
      navigate('/');
    } catch (e) { toastError(e); }
  };
  const like = async () => {
    try {
      await api(`/api/characters/${main.id}/like`, { method: 'POST', body: { liked: !main.liked } });
      await refreshCharacters();
      await reload();
    } catch (e) { toastError(e); }
  };
  const share = () => openModal({
    title: 'Share', size: 'small', render: () => html`<div class="dialog-content share-list">
      ${!group && html`<button class="panel-item" onClick=${() => download(`/api/characters/${main.id}/export?format=json`)}>
        <${Icon} name="file-json" size=${19} /><span class="panel-item-label">Download character card (JSON)</span></button>`}
      ${!group && main.avatar && main.avatar.endsWith('.png') && html`<button class="panel-item" onClick=${() => download(`/api/characters/${main.id}/export?format=png`)}>
        <${Icon} name="image" size=${19} /><span class="panel-item-label">Download character card (PNG)</span></button>`}
      <button class="panel-item" onClick=${() => download(`/api/chats/${chat.id}/export?format=txt`)}>
        <${Icon} name="download" size=${19} /><span class="panel-item-label">Download chat as text</span></button>
      <button class="panel-item" onClick=${() => download(`/api/chats/${chat.id}/export?format=md`)}>
        <${Icon} name="download" size=${19} /><span class="panel-item-label">Download chat as Markdown</span></button>
      <button class="panel-item" onClick=${() => download(`/api/chats/${chat.id}/export?format=json`)}>
        <${Icon} name="file-json" size=${19} /><span class="panel-item-label">Download chat as JSON</span></button>
      ${!env.embedded && html`<button class="panel-item" onClick=${() => { copyText(location.href); closeModal(); }}>
        <${Icon} name="link" size=${19} /><span class="panel-item-label">Copy link to this chat</span></button>`}
    </div>` });

  let body = null;
  if (view === 'main') {
    body = html`<div class="panel">
      ${group ? html`<div class="panel-hero">
          <div class="avatar-stack big">${characters.map((c) => html`<${Avatar} src=${c.avatar} name=${c.name} size=${56} />`)}</div>
          <div class="panel-hero-name">${chat.title || characters.map((c) => c.name).join(', ')}</div>
          <div class="muted small">${characters.length} characters</div>
        </div>`
        : html`<div class="panel-hero">
          <${Avatar} src=${main.avatar} name=${main.name} size=${80} />
          <div class="panel-hero-name">${main.name}</div>
          <div class="muted small">By @${main.creator || 'you'}</div>
          ${main.tagline && html`<div class="panel-hero-tagline">${main.tagline}</div>`}
          <div class="panel-hero-stats"><${Icon} name="message-circle" size=${14} />${compactNumber(main.interactions)}</div>
          <div class="panel-hero-actions">
            <button class=${cls('btn small', main.liked ? 'primary' : 'ghost')} onClick=${like}>
              <${Icon} name="heart" size=${15} fill=${main.liked ? 'currentColor' : 'none'} />${main.liked ? 'Liked' : 'Like'}</button>
            <button class="btn small ghost" onClick=${share}><${Icon} name="share-2" size=${15} />Share</button>
            <button class="btn small ghost" onClick=${() => navigate(`/edit/${main.id}`)}><${Icon} name="pencil" size=${15} />Edit</button>
          </div>
        </div>`}
      <div class="panel-list">
        <${PanelItem} icon="message-square-plus" label="New chat" onClick=${newChat} />
        <${PanelItem} icon="history" label="History" onClick=${() => setView('history')} />
        <div class="panel-sep"></div>
        <${PanelItem} icon="notebook-pen" label="Memory" value=${chat.memory ? 'Notes saved' : ''} onClick=${() => setView('memory')} />
        <${PanelItem} icon="pin" label="Pinned" value=${pinnedCount || ''} onClick=${() => setView('pinned')} />
        <${PanelItem} icon="circle-user-round" label="Persona" value=${persona ? persona.name : 'None'} onClick=${() => setView('persona')} />
        ${ttsSupported && html`<${PanelItem} icon="audio-lines" label="Voice" value=${(main.voice && main.voice.name) ? main.voice.name.split(' ')[0] : 'Default'} onClick=${() => setView('voice')} />`}
        <${PanelItem} icon="sparkles" label="Style" value=${style.label} onClick=${() => setView('style')} />
        <${PanelItem} icon="palette" label="Customize" onClick=${() => setView('customize')} />
        <div class="panel-sep"></div>
        <${PanelItem} icon="theater" label="Scenario" value=${chat.scenario ? 'On' : ''} onClick=${() => setView('scenario')} />
        ${group && html`<${PanelItem} icon="users" label="Characters" value=${characters.length} onClick=${() => setView('members')} />`}
        <${PanelItem} icon="sliders-horizontal" label="Generation settings" onClick=${() => setView('generation')} />
        ${group && html`<${PanelItem} icon="share-2" label="Export chat" onClick=${share} />`}
        <div class="panel-sep"></div>
        <button type="button" class="panel-item danger" onClick=${del}><${Icon} name="trash-2" size=${19} /><span class="panel-item-label">Delete chat</span></button>
      </div>
    </div>`;
  } else if (view === 'history') {
    body = html`<${HistoryView} chat=${chat} main=${main} group=${group} newChat=${newChat} />`;
  } else if (view === 'pinned') {
    body = html`<div class="panel">
      <p class="muted small">Pinned messages are always part of what the character remembers, even in very long chats.</p>
      <${PinnedList} turns=${turns} characters=${characters} main=${main} setBundle=${setBundle} />
    </div>`;
  } else if (view === 'persona') {
    body = html`<${PersonaPicker} chat=${chat} patchChat=${patchChat} />`;
  } else if (view === 'memory') {
    body = html`<${MemoryView} chat=${chat} turns=${turns} characters=${characters} main=${main} patchChat=${patchChat} setBundle=${setBundle} setView=${setView} />`;
  } else if (view === 'scenario') {
    body = html`<${TextSetting} key="scenario" initial=${chat.scenario} max=${s.limits.scenario || 4000} rows=${8}
      hint="Set the scene for this chat: where and when it takes place, what is happening, and who everyone is."
      placeholder="e.g. A stormy night at a mountain inn. The pass is closed and a stranger has just arrived soaked to the bone."
      onSave=${(v) => patchChat({ scenario: v }, 'Scenario saved')} />`;
  } else if (view === 'style') {
    body = html`<div class="panel">
      <p class="muted small">Choose how ${group ? 'characters reply' : `${main.name} replies`} in this chat.</p>
      <div class="radio-cards">
        ${Object.entries(s.styles).map(([k, v]) => html`<button type="button" class=${cls('radio-card', chat.style === k && 'active')}
          aria-pressed=${chat.style === k ? 'true' : 'false'} onClick=${() => patchChat({ style: k }, `Style: ${v.label}`)}>
          <span class="radio-dot"></span><span><span class="radio-title">${v.label}</span><span class="radio-desc">${v.description}</span></span>
        </button>`)}
      </div>
      <button class="link-btn" onClick=${() => setView('generation')}>Advanced generation settings</button>
    </div>`;
  } else if (view === 'voice') {
    body = html`<${VoiceSettings} character=${main} reload=${reload} />`;
  } else if (view === 'customize') {
    body = html`<div class="panel">
      <p class="muted small">Set a background image for this chat.</p>
      <${BgPreview} src=${chat.background} />
      <div class="row gap">
        <${ImagePicker} value=${chat.background} name="Background" size=${56} round=${false} label="Choose background"
          onChange=${(url) => patchChat({ background: url }, url ? 'Background updated' : 'Background removed')} />
      </div>
      ${chat.background && html`<${Slider} label="Dim background" min=${0} max=${0.9} step=${0.05}
        value=${(chat.settings && chat.settings.background_dim) ?? 0.55} format=${(v) => `${Math.round(v * 100)}%`}
        onChange=${(v) => patchChat({ settings: { background_dim: v } })} />`}
      <div class="divider"></div>
      <p class="muted small">Message layout (all chats)</p>
      <div class="radio-cards">
        ${[['classic', 'Classic', 'Your messages on the right in a bubble'], ['stacked', 'Stacked', 'Everyone on the left with avatars']].map(([k, l, d]) => html`
          <button type="button" class=${cls('radio-card', (s.prefs.chat_layout || 'classic') === k && 'active')} onClick=${() => savePrefs({ chat_layout: k })}>
            <span class="radio-dot"></span><span><span class="radio-title">${l}</span><span class="radio-desc">${d}</span></span></button>`)}
      </div>
    </div>`;
  } else if (view === 'generation') {
    body = html`<${GenerationSettings} chat=${chat} patchChat=${patchChat} />`;
  } else if (view === 'members') {
    body = html`<${MembersView} chat=${chat} characters=${characters} patchChat=${patchChat} />`;
  }

  return html`<${Sheet} open=${!!view} onClose=${() => setView(null)} title=${titles[view] || ''} back=${back}>${body}<//>`;
}

// ---------------------------------------------------------------- memory
function PinnedList({ turns, characters, main, setBundle }) {
  const pins = turns.filter((t) => t.pinned);
  const unpin = async (t) => {
    try {
      const nt = await api(`/api/turns/${t.id}/pin`, { method: 'POST', body: { pinned: false } });
      setBundle((b) => replaceTurn(b, nt));
    } catch (e) { toastError(e); }
  };
  if (!pins.length) {
    return html`<${EmptyState} icon="pin" title="No pinned messages" body="Open a message's menu and choose Pin to keep it in the character's memory." />`;
  }
  return html`<div class="pinned-list">${pins.map((t) => html`<div class="pinned-item" key=${t.id}>
    <button class="pinned-text" title="Show in chat"
      onClick=${() => revealInApp(findInApp(`turn-${t.id}`))}>
      <span class="pinned-who">${t.author === 'user' ? 'You' : (characters.find((c) => c.id === t.character_id) || main).name}</span>
      ${stripMarkdown(primary(t).content).slice(0, 220)}</button>
    <button class="icon-btn small" aria-label="Unpin" title="Unpin" onClick=${() => unpin(t)}><${Icon} name="pin-off" size=${16} /></button>
  </div>`)}</div>`;
}

const USAGE_PARTS = [
  ['setup', 'Character and instructions'],
  ['notes', 'Story notes and scenario'],
  ['pinned', 'Pinned messages'],
  ['messages', 'Recent messages'],
];

/** Thin segmented bar: how the model's context window is spent right now. */
function ContextUsage({ ctx }) {
  if (!ctx) return html`<div class="usage-loading"><${Spinner} size=${18} /></div>`;
  const total = Math.max(ctx.context_size || 1, 1);
  const fmt = (n) => Number(n || 0).toLocaleString();
  const parts = USAGE_PARTS.map(([k, label], i) => ({ k, label, n: (ctx.parts || {})[k] || 0, slot: i + 1 }));
  const used = parts.reduce((a, p) => a + p.n, 0);
  const pct = (n) => `${Math.max(0, Math.min(100, (n / total) * 100)).toFixed(2)}%`;
  const share = (n) => `${Math.round((n / total) * 100)}%`;
  const aria = `Memory usage: ${fmt(used)} of ${fmt(total)} tokens. ` + parts.map((p) => `${p.label} ${fmt(p.n)}`).join(', ')
    + `. ${fmt(ctx.reserved)} kept free for the reply.`;
  return html`<div class="usage">
    <div class="usage-bar" role="img" aria-label=${aria}>
      ${parts.filter((p) => p.n > 0).map((p) => html`<span class=${`usage-seg s${p.slot}`} style=${`width:${pct(p.n)}`}
        title=${`${p.label}: ${fmt(p.n)} tokens (${share(p.n)})`}></span>`)}
    </div>
    <ul class="usage-list">
      ${parts.map((p) => html`<li><span class=${`usage-swatch s${p.slot}`}></span><span class="usage-name">${p.label}</span>
        <span class="usage-num">${fmt(p.n)}</span></li>`)}
      <li class="usage-free"><span class="usage-swatch track"></span><span class="usage-name">Kept free for the reply</span>
        <span class="usage-num">${fmt(ctx.reserved)}</span></li>
    </ul>
    <p class="muted small">${fmt(used)} of ${fmt(total)} tokens used${ctx.exact ? '' : ' (estimated)'}.
      ${ctx.dropped > 0 ? ` The oldest ${plural(ctx.dropped, 'message')} no longer fit. Pin messages or add story notes to keep what matters.` : ' The whole conversation fits.'}</p>
  </div>`;
}

function MemoryView({ chat, turns, characters, main, patchChat, setBundle }) {
  const s = useStore();
  const max = s.limits.memory || 2000;
  const [v, setV] = useState(chat.memory || '');
  const [ctx, setCtx] = useState(null);
  const pinnedKey = turns.filter((t) => t.pinned).map((t) => t.id).join(',');
  useEffect(() => { setV(chat.memory || ''); }, [chat.id, chat.memory]);
  useEffect(() => {
    let live = true;
    api(`/api/chats/${chat.id}/context`).then((c) => { if (live) setCtx(c); }).catch(() => { if (live) setCtx(null); });
    return () => { live = false; };
  }, [chat.id, chat.memory, chat.scenario, chat.persona_id, turns.length, pinnedKey]);
  const dirty = v !== (chat.memory || '');
  const who = isGroup(characters) ? 'the characters' : (main.name || 'the character');
  return html`<div class="panel memory-view">
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Story notes</span>
        <span class=${cls('counter', v.length > max && 'over')}>${v.length.toLocaleString()}/${max.toLocaleString()}</span></div>
      <p class="muted small">Things ${who} should always remember in this chat: names, relationships, events, preferences.</p>
      <textarea class="input" rows=${7} maxLength=${max} value=${v} aria-label="Story notes"
        placeholder=${`e.g. ${main.name || 'The character'} and I met at the harbor. My sister is named Lea. We promised to find the lost map.`}
        onInput=${(e) => setV(e.target.value)}></textarea>
      <div class="row end gap">
        ${dirty && html`<button class="btn ghost small" onClick=${() => setV(chat.memory || '')}>Reset</button>`}
        <button class="btn primary small" disabled=${!dirty} onClick=${() => patchChat({ memory: v.trim() }, 'Story notes saved')}>Save</button>
      </div>
    </section>
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Pinned messages</span></div>
      <${PinnedList} turns=${turns} characters=${characters} main=${main} setBundle=${setBundle} />
    </section>
    <section class="mem-section">
      <div class="mem-head"><span class="mem-title">Memory usage</span></div>
      <${ContextUsage} ctx=${ctx} />
    </section>
  </div>`;
}

function isGroup(characters) { return (characters || []).length > 1; }

/** Background preview for the Customize panel (loads media through the bridge when embedded). */
function BgPreview({ src }) {
  const url = useMediaUrl(src || '');
  return html`<div class="bg-preview" style=${url ? `background-image:url("${url}")` : ''}>
    ${!src && html`<span class="muted small">No background</span>`}
  </div>`;
}

function TextSetting({ initial, max, rows, hint, placeholder, onSave }) {
  const [v, setV] = useState(initial || '');
  const dirty = v !== (initial || '');
  return html`<div class="panel">
    <p class="muted small">${hint}</p>
    <label class="field">
      <span class="field-head"><span class="field-label"></span><span class=${cls('counter', v.length > max && 'over')}>${v.length}/${max}</span></span>
      <textarea class="input" rows=${rows} maxLength=${max} value=${v} placeholder=${placeholder} onInput=${(e) => setV(e.target.value)}></textarea>
    </label>
    <div class="row end gap">
      ${dirty && html`<button class="btn ghost small" onClick=${() => setV(initial || '')}>Reset</button>`}
      <button class="btn primary small" disabled=${!dirty} onClick=${() => onSave(v)}>Save</button>
    </div>
  </div>`;
}

function HistoryView({ chat, main, group, newChat }) {
  const [list, setList] = useState(null);
  const load = () => api(`/api/chats?character_id=${encodeURIComponent(main.id)}`).then(setList).catch(toastError);
  useEffect(load, [chat.id]);
  const del = async (c) => {
    if (!(await confirmDialog({ title: 'Delete this chat?', confirm: 'Delete', danger: true }))) return;
    await api(`/api/chats/${c.id}`, { method: 'DELETE' }).catch(toastError);
    await refreshChats();
    if (c.id === chat.id) navigate('/'); else load();
  };
  const rename = (c) => openModal({
    title: 'Rename chat', size: 'small', render: () => html`<${RenameForm} initial=${c.title || ''} onSave=${async (title) => {
      try {
        await api(`/api/chats/${c.id}`, { method: 'PATCH', body: { title } });
        closeModal();
        await refreshChats();
        load();
      } catch (e) { toastError(e); }
    }} />`,
  });
  if (!list) return html`<div class="panel center"><${Spinner} /></div>`;
  const shown = group ? list.filter((c) => c.member_ids.length > 1) : list.filter((c) => c.member_ids.length === 1);
  return html`<div class="panel">
    <button class="btn primary wide" onClick=${newChat}><${Icon} name="message-square-plus" size=${16} />New chat</button>
    <div class="list">
      ${shown.map((c) => html`<div class=${cls('list-row', c.id === chat.id && 'active')} key=${c.id}>
        <a class="list-main" href=${`/chat/${c.id}`} onClick=${(e) => link(e, `/chat/${c.id}`)}>
          <span class="list-title">${c.title || timeAgo(c.updated_at)} ${c.id === chat.id ? html`<span class="tag">Current</span>` : ''}</span>
          <span class="list-sub">${stripMarkdown(c.last_message || '').slice(0, 120) || 'No messages yet'}</span>
          <span class="list-meta">${plural(c.turn_count, 'message')} · ${new Date(c.updated_at * 1000).toLocaleString()}</span>
        </a>
        <${Menu} label="Chat options" icon="ellipsis" items=${[
          { label: 'Rename', icon: 'pencil', onClick: () => rename(c) },
          { label: 'Delete', icon: 'trash-2', danger: true, onClick: () => del(c) },
        ]} />
      </div>`)}
    </div>
  </div>`;
}

function RenameForm({ initial, onSave }) {
  const [v, setV] = useState(initial);
  const ref = useRef(null);
  useEffect(() => { focusEl(ref.current); }, []);
  return html`<form class="dialog-content" onSubmit=${(e) => { e.preventDefault(); onSave(v.trim()); }}>
    <input ref=${ref} class="input" maxLength=${80} value=${v} placeholder="Chat name" aria-label="Chat name"
      onInput=${(e) => setV(e.target.value)} />
    <div class="row end gap"><button type="button" class="btn ghost small" onClick=${closeModal}>Cancel</button>
      <button type="submit" class="btn primary small">Save</button></div>
  </form>`;
}

function PersonaPicker({ chat, patchChat }) {
  const s = useStore();
  const [editing, setEditing] = useState(null);
  if (editing) {
    return html`<div class="panel"><${PersonaEditor} persona=${editing === 'new' ? null : editing}
      onDone=${async (p) => { setEditing(null); await refreshPersonas(); if (p && editing === 'new') patchChat({ persona_id: p.id }, `Persona: ${p.name}`); }} /></div>`;
  }
  const options = [{ id: null, name: 'No persona', description: `Use your profile name (${s.profile.display_name || s.profile.username})` }, ...s.personas];
  return html`<div class="panel">
    <p class="muted small">A persona tells the character who you are in this chat.</p>
    <div class="radio-cards">
      ${options.map((p) => html`<div class=${cls('radio-card', (chat.persona_id || null) === p.id && 'active')}>
        <button type="button" class="radio-card-main" onClick=${() => patchChat({ persona_id: p.id }, p.id ? `Persona: ${p.name}` : 'Persona removed')}>
          <span class="radio-dot"></span>
          ${p.id ? html`<${Avatar} src=${p.avatar} name=${p.name} size=${32} />` : null}
          <span><span class="radio-title">${p.name}${p.is_default ? html` <span class="tag">Default</span>` : ''}</span>
            <span class="radio-desc">${(p.description || '').slice(0, 120)}</span></span>
        </button>
        ${p.id && html`<button class="icon-btn small" aria-label="Edit persona" onClick=${() => setEditing(p)}><${Icon} name="pencil" size=${15} /></button>`}
      </div>`)}
    </div>
    <button class="btn ghost wide" onClick=${() => setEditing('new')}><${Icon} name="plus" size=${16} />Create a persona</button>
  </div>`;
}

function GenerationSettings({ chat, patchChat }) {
  const s = useStore();
  const own = (chat.settings && chat.settings.gen) || {};
  const style = (s.styles[chat.style] || {}).params || {};
  const base = { ...s.gen, ...style };
  const [v, setV] = useState({ ...base, ...own });
  const set = (k) => (val) => setV((x) => ({ ...x, [k]: val }));
  const save = () => {
    const diff = {};
    for (const k of ['temperature', 'min_p', 'top_p', 'top_k', 'repetition_penalty', 'max_tokens', 'reasoning', 'context_size']) {
      if (v[k] !== base[k]) diff[k] = v[k];
    }
    patchChat({ settings: { gen: diff } }, 'Generation settings saved for this chat');
  };
  const reset = () => { setV({ ...base }); patchChat({ settings: { gen: {} } }, 'Using default settings'); };
  return html`<div class="panel">
    <p class="muted small">Overrides for this chat only. Global defaults live in Settings → Generation.</p>
    <${Toggle} label="Think before replying" hint="The model reasons privately first (slower, often smarter)." checked=${v.reasoning === 'on'}
      onChange=${(on) => set('reasoning')(on ? 'on' : 'off')} />
    <${Slider} label="Temperature" min=${0} max=${2} step=${0.05} value=${v.temperature} onChange=${set('temperature')} hint="Higher is more creative, lower is more focused." />
    <${Slider} label="Min P" min=${0} max=${0.5} step=${0.01} value=${v.min_p} onChange=${set('min_p')} hint="Cuts unlikely words. 0.05 to 0.1 works well." />
    <${Slider} label="Top P" min=${0.5} max=${1} step=${0.01} value=${v.top_p} onChange=${set('top_p')} />
    <${Slider} label="Top K" min=${0} max=${200} step=${1} value=${v.top_k} onChange=${set('top_k')} format=${(x) => (x ? x : 'off')} />
    <${Slider} label="Repetition penalty" min=${1} max=${1.5} step=${0.01} value=${v.repetition_penalty} onChange=${set('repetition_penalty')} />
    <${Slider} label="Max reply length (tokens)" min=${64} max=${2048} step=${16} value=${v.max_tokens} onChange=${set('max_tokens')} />
    <${Slider} label="Context size (tokens)" min=${2048} max=${Math.max(s.status.max_model_len || 32768, 2048)} step=${1024}
      value=${Math.min(v.context_size, s.status.max_model_len || v.context_size)} onChange=${set('context_size')}
      hint="How much of the conversation the model reads. Limited by the server." />
    <div class="row end gap">
      <button class="btn ghost small" onClick=${reset}>Reset</button>
      <button class="btn primary small" onClick=${save}>Save</button>
    </div>
  </div>`;
}

function VoiceSettings({ character, reload }) {
  const s = useStore();
  const [voices, setVoices] = useState(getVoices());
  const [v, setV] = useState({ name: '', rate: 1, pitch: 1, ...(character.voice || {}) });
  useEffect(() => {
    const t = setInterval(() => { const vs = getVoices(); if (vs.length !== voices.length) setVoices(vs); }, 500);
    return () => clearInterval(t);
  }, [voices.length]);
  const save = async (next) => {
    setV(next);
    try {
      await api(`/api/characters/${character.id}`, { method: 'PATCH', body: { voice: next } });
      await refreshCharacters();
      reload();
    } catch (e) { toastError(e); }
  };
  const sample = character.greeting ? stripMarkdown(character.greeting.replace(/\*[^*]+\*/g, '')).slice(0, 160) : `Hello, I'm ${character.name}.`;
  const sorted = [...voices].sort((a, b) => (a.lang || '').localeCompare(b.lang || '') || a.name.localeCompare(b.name));
  return html`<div class="panel">
    <p class="muted small">Voices come from your browser and device, so the list differs between devices.</p>
    <label class="field"><span class="field-label">Voice for ${character.name}</span>
      <select class="input" value=${v.name} onChange=${(e) => save({ ...v, name: e.target.value })}>
        <option value="">Browser default</option>
        ${sorted.map((x) => html`<option value=${x.name}>${x.name} (${x.lang})</option>`)}
      </select>
    </label>
    <${Slider} label="Speed" min=${0.5} max=${2} step=${0.05} value=${v.rate} onChange=${(r) => setV({ ...v, rate: r })} />
    <${Slider} label="Pitch" min=${0} max=${2} step=${0.05} value=${v.pitch} onChange=${(p) => setV({ ...v, pitch: p })} />
    <div class="row gap">
      <button class="btn ghost small" onClick=${() => speak(sample, v)}><${Icon} name="play" size=${15} />Test</button>
      <button class="btn primary small" onClick=${() => save(v)}>Save</button>
    </div>
    <div class="divider"></div>
    <${Toggle} label="Read replies aloud automatically" checked=${!!s.prefs.autoplay_voice} onChange=${(on) => savePrefs({ autoplay_voice: on })} />
  </div>`;
}

function MembersView({ chat, characters, patchChat }) {
  const s = useStore();
  const ids = chat.member_ids;
  const others = s.characters.filter((c) => !ids.includes(c.id));
  return html`<div class="panel">
    <div class="list">
      ${characters.map((c) => html`<div class="list-row">
        <${Avatar} src=${c.avatar} name=${c.name} size=${36} />
        <span class="list-main"><span class="list-title">${c.name}</span><span class="list-sub">${c.tagline}</span></span>
        <button class="icon-btn small" disabled=${ids.length <= 1} aria-label=${`Remove ${c.name}`} title="Remove from chat"
          onClick=${() => patchChat({ member_ids: ids.filter((i) => i !== c.id) }, `${c.name} left the chat`)}><${Icon} name="x" size=${16} /></button>
      </div>`)}
    </div>
    <div class="divider"></div>
    <p class="muted small">Add characters</p>
    <div class="list">
      ${others.map((c) => html`<button class="list-row" onClick=${() => patchChat({ member_ids: [...ids, c.id] }, `${c.name} joined the chat`)}>
        <${Avatar} src=${c.avatar} name=${c.name} size=${36} />
        <span class="list-main"><span class="list-title">${c.name}</span><span class="list-sub">${c.tagline}</span></span>
        <${Icon} name="plus" size=${16} />
      </button>`)}
    </div>
  </div>`;
}

// ----------------------------------------------------------------- calls
function CallOverlay({ character, onClose, send, busy, gen, stop }) {
  const [state, setState] = useState('idle'); // idle | listening | thinking | speaking
  const [heard, setHeard] = useState('');
  const [muted, setMuted] = useState(false);
  const [err, setErr] = useState('');
  const alive = useRef(true);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const loop = async () => {
    while (alive.current) {
      if (mutedRef.current || !sttSupported) { await new Promise((r) => setTimeout(r, 300)); continue; }
      setState('listening');
      setHeard('');
      let text = '';
      try {
        text = await listenOnce({ onInterim: setHeard });
      } catch (e) {
        setErr(e.message);
        setMuted(true);
        continue;
      }
      if (!alive.current) break;
      if (!text) continue;
      setHeard(text);
      setState('thinking');
      await send(text);   // reply is spoken by the chat page while the call is open
      setState('idle');
    }
  };
  useEffect(() => {
    alive.current = true;
    if (!sttSupported) setErr('Voice input is not supported in this browser (try Chrome, Edge or Safari). Type your messages; replies are read aloud.');
    loop();
    return () => { alive.current = false; stopListening(); stopSpeaking(); };
  }, []);
  const label = busy ? (gen && gen.content ? 'Speaking…' : 'Thinking…') : state === 'listening' ? 'Listening…' : muted ? 'Microphone off' : 'Connected';
  return html`<div class="call-overlay" role="dialog" aria-label=${`Call with ${character.name}`}>
    <div class="call-card">
      <div class=${cls('call-avatar', (busy || state === 'listening') && 'pulse')}><${Avatar} src=${character.avatar} name=${character.name} size=${132} /></div>
      <div class="call-name">${character.name}</div>
      <div class="call-state">${label}</div>
      ${heard && html`<div class="call-heard">“${heard}”</div>`}
      ${err && html`<div class="call-error">${err}</div>`}
      <div class="call-actions">
        <button class=${cls('call-btn', muted && 'off')} aria-label=${muted ? 'Unmute' : 'Mute'} disabled=${!sttSupported}
          onClick=${() => { setMuted(!muted); if (!muted) stopListening(); }}><${Icon} name=${muted ? 'mic-off' : 'mic'} size=${24} /></button>
        <button class="call-btn end" aria-label="End call" onClick=${() => { alive.current = false; if (busy) stop(); onClose(); }}>
          <${Icon} name="phone-off" size=${24} /></button>
      </div>
    </div>
  </div>`;
}
