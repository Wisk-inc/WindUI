// Create / edit a character, and import character cards.
import {
  html, useState, useEffect, useRef, useStore, store, navigate, goBack, api, toast, toastError, confirmDialog, refreshCharacters,
  refreshChats, pickFile, download, cls, charById, focusEl
} from '../lib.js';
import { Icon, Field, Toggle, ImagePicker, Spinner, Segmented } from '../ui.js';
import { getVoices, speak, ttsSupported } from '../voice.js';
import { startNewChat } from './chat.js';

const SUGGESTED_TAGS = ['Anime', 'Fantasy', 'Sci-Fi', 'Adventure', 'Romance', 'Mystery', 'Horror', 'Comedy', 'Slice of Life',
  'Games', 'Helpers', 'Learning', 'Language Learning', 'Creativity & Writing', 'History', 'Movies & TV', 'Books', 'Discussion'];

export async function importCharacterCard() {
  const file = await pickFile('.json,.png,application/json,image/png');
  if (!file) return;
  try {
    const ch = await api('/api/characters/import', { method: 'POST', raw: file, headers: { 'Content-Type': 'application/octet-stream' } });
    await refreshCharacters();
    toast(`Imported ${ch.name}`, 'success');
    navigate(`/character/${ch.id}`);
  } catch (e) {
    toastError(e);
  }
}

const EMPTY = {
  name: '', tagline: '', description: '', greeting: '', alt_greetings: [], definition: '', system_prompt: '', avatar: '',
  tags: [], visibility: 'public', dynamic_greeting: false, definition_private: false, voice: {},
};

function estimateTokens(text) {
  return Math.ceil((text || '').length / 3.6);
}

/** Insert text at the cursor of a textarea and return the new value. */
function insertAtCursor(el, value, text) {
  if (!el) return value + text;
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? value.length;
  const next = value.slice(0, start) + text + value.slice(end);
  requestAnimationFrame(() => { focusEl(el); el.selectionStart = el.selectionEnd = start + text.length; });
  return next;
}

const NAME_MIN = 3;

export function CharacterEditor({ id }) {
  const s = useStore();
  const L = s.limits;
  const [c, setC] = useState(id ? null : { ...EMPTY });
  const [advanced, setAdvanced] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const defRef = useRef(null);
  useEffect(() => {
    if (!id) return;
    api(`/api/characters/${id}`).then((ch) => setC({ ...EMPTY, ...ch })).catch((e) => { toastError(e); navigate('/'); });
  }, [id]);
  if (!c) return html`<div class="page-center"><${Spinner} size=${28} /></div>`;

  const set = (k) => (v) => setC((x) => ({ ...x, [k]: v }));
  const valid = c.name.trim().length >= NAME_MIN;
  const toggleTag = (t) => set('tags')(c.tags.includes(t) ? c.tags.filter((x) => x !== t) : [...c.tags, t].slice(0, 12));
  const addTag = () => {
    const t = tagInput.trim().slice(0, 30);
    if (t && !c.tags.includes(t)) set('tags')([...c.tags, t].slice(0, 12));
    setTagInput('');
  };

  const save = async (andChat) => {
    if (!valid) return toast(`The name needs at least ${NAME_MIN} characters`, 'error');
    setSaving(true);
    try {
      const body = { ...c, alt_greetings: (c.alt_greetings || []).filter((g) => g.trim()) };
      const ch = id ? await api(`/api/characters/${id}`, { method: 'PATCH', body }) : await api('/api/characters', { method: 'POST', body });
      await refreshCharacters();
      toast(id ? 'Character saved' : `${ch.name} was created`, 'success');
      if (andChat) await startNewChat(ch.id);
      else navigate(`/character/${ch.id}`);
    } catch (e) {
      toastError(e);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!(await confirmDialog({ title: `Delete ${c.name}?`, body: 'The character and all chats with it will be permanently deleted.', confirm: 'Delete', danger: true }))) return;
    try {
      await api(`/api/characters/${id}`, { method: 'DELETE' });
      await Promise.all([refreshCharacters(), refreshChats()]);
      toast('Character deleted');
      navigate('/');
    } catch (e) { toastError(e); }
  };
  const duplicate = async () => {
    try {
      const ch = await api(`/api/characters/${id}/duplicate`, { method: 'POST' });
      await refreshCharacters();
      navigate(`/edit/${ch.id}`);
      toast('Copy created. You are now editing the copy.');
    } catch (e) { toastError(e); }
  };

  const voices = getVoices();
  return html`<div class="page form-page">
    <header class="form-head">
      <button class="icon-btn" aria-label="Back" onClick=${() => goBack('/')}><${Icon} name="arrow-left" /></button>
      <h1>${id ? `Edit ${c.name || 'character'}` : 'Create a Character'}</h1>
      ${id && html`<div class="form-head-actions">
        <button class="btn ghost small" onClick=${() => download(`/api/characters/${id}/export?format=json`)}><${Icon} name="download" size=${15} />Export</button>
        <button class="btn ghost small" onClick=${duplicate}><${Icon} name="copy" size=${15} />Duplicate</button>
      </div>`}
    </header>

    <div class="form-card">
      <div class="avatar-field">
        <${ImagePicker} value=${c.avatar} onChange=${set('avatar')} name=${c.name || '?'} size=${112} label="Character image" />
        <span class="hint">Square images work best (PNG, JPEG, WebP, GIF up to 12 MB).</span>
      </div>

      <${Field} label="Character name" required value=${c.name} onInput=${set('name')} max=${L.name} placeholder="e.g. Albert Einstein"
        hint=${c.name && c.name.trim().length < NAME_MIN ? `At least ${NAME_MIN} characters.` : ''} />
      <${Field} label="Tagline" value=${c.tagline} onInput=${set('tagline')} max=${L.tagline} placeholder="Add a short tagline of your Character" />
      <${Field} label="Description" multiline rows=${3} value=${c.description} onInput=${set('description')} max=${L.description}
        placeholder="How would your Character describe themselves?" />
      <${Field} label="Greeting" multiline rows=${4} value=${c.greeting} onInput=${set('greeting')} max=${L.greeting}
        placeholder="e.g. Hello, I am Albert. Ask me anything about my scientific contributions."
        hint="The first message your character sends. Use *asterisks* for actions. {{user}} becomes the user's name." />

      ${ttsSupported && html`<label class="field"><span class="field-label">Voice</span>
        <div class="row gap">
          <select class="input" value=${(c.voice || {}).name || ''} onChange=${(e) => set('voice')({ ...(c.voice || {}), name: e.target.value })}>
            <option value="">Browser default</option>
            ${voices.map((v) => html`<option value=${v.name}>${v.name} (${v.lang})</option>`)}
          </select>
          <button type="button" class="btn ghost small" onClick=${() => speak(c.greeting || `Hello, I'm ${c.name || 'your character'}.`, c.voice || {})}>
            <${Icon} name="play" size=${15} />Test</button>
        </div>
        <span class="hint">Voices are provided by the browser and may differ on other devices.</span></label>`}

      <div class="field">
        <span class="field-label">Tags</span>
        <div class="chips wrap">
          ${[...new Set([...SUGGESTED_TAGS, ...c.tags])].map((t) => html`<button type="button" class=${cls('chip small', c.tags.includes(t) && 'active')}
            aria-pressed=${c.tags.includes(t) ? 'true' : 'false'} onClick=${() => toggleTag(t)}>${t}</button>`)}
        </div>
        <div class="row gap">
          <input class="input" placeholder="Add a custom tag" value=${tagInput} maxLength=${30} onInput=${(e) => setTagInput(e.target.value)}
            onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
          <button type="button" class="btn ghost small" disabled=${!tagInput.trim()} onClick=${addTag}>Add</button>
        </div>
      </div>

      <div class="field">
        <span class="field-label">Visibility</span>
        <${Segmented} value=${c.visibility} onChange=${set('visibility')} options=${[
          { value: 'public', label: 'Public', icon: 'globe' }, { value: 'unlisted', label: 'Unlisted', icon: 'link' }, { value: 'private', label: 'Private', icon: 'lock' }]} />
        <span class="hint">${{ public: 'Shown on Discover and in search.', unlisted: 'Hidden from Discover; still in search and your profile.', private: 'Only on your profile.' }[c.visibility]}</span>
      </div>

      <button type="button" class="disclosure" aria-expanded=${advanced ? 'true' : 'false'} onClick=${() => setAdvanced(!advanced)}>
        <${Icon} name=${advanced ? 'chevron-up' : 'chevron-down'} size=${18} />More options
      </button>
      ${advanced && html`<div class="advanced">
        <${Field} label="Definition" multiline rows=${12} mono value=${c.definition} onInput=${set('definition')} max=${L.definition}
          inputRef=${defRef}
          toolbar=${html`<div class="field-toolbar" role="toolbar" aria-label="Insert into definition">
            ${[['{{char}}', 'Insert {{char}}'], ['{{user}}', 'Insert {{user}}'], ['\nEND_OF_DIALOG\n', 'Insert end of dialog']].map(([text, label]) => html`
              <button type="button" class="chip small" key=${label}
                onClick=${(e) => { e.preventDefault(); set('definition')(insertAtCursor(defRef.current, c.definition || '', text)); }}>${label}</button>`)}
          </div>`}
          placeholder=${'Describe personality, background, appearance, how they talk, and add example conversations, e.g.\n\n{{char}}: *adjusts glasses* Ah, a fellow curious mind!\n{{user}}: What are you working on?\n{{char}}: Relativity, of course. Light is the key.'}
          hint=${`Everything the character should know. Example dialogue lines with {{char}}: and {{user}}: teach their voice. About ${estimateTokens(c.definition)} tokens.`} />
        <${Toggle} label="AI-generated greeting for new chats" hint="Write a fresh opening message for each new chat instead of always using the greeting."
          checked=${c.dynamic_greeting} onChange=${set('dynamic_greeting')} />
        <${Toggle} label="Keep definition private when sharing" hint="Exported cards will not include the definition."
          checked=${c.definition_private} onChange=${set('definition_private')} />
        <div class="field">
          <span class="field-head"><span class="field-label">Alternate greetings</span><span class="counter">${(c.alt_greetings || []).length}</span></span>
          <span class="hint">Extra openings you can swipe between at the start of a chat.</span>
          ${(c.alt_greetings || []).map((g, i) => html`<div class="alt-greeting">
            <textarea class="input" rows="3" value=${g} maxLength=${L.greeting}
              onInput=${(e) => set('alt_greetings')(c.alt_greetings.map((x, j) => (j === i ? e.target.value : x)))}></textarea>
            <button type="button" class="icon-btn small" aria-label="Remove greeting" onClick=${() => set('alt_greetings')(c.alt_greetings.filter((_, j) => j !== i))}>
              <${Icon} name="trash-2" size=${16} /></button>
          </div>`)}
          <button type="button" class="btn ghost small" onClick=${() => set('alt_greetings')([...(c.alt_greetings || []), ''])}>
            <${Icon} name="plus" size=${15} />Add greeting</button>
        </div>
        <${Field} label="Custom instructions" multiline rows=${4} mono value=${c.system_prompt} onInput=${set('system_prompt')} max=${L.system_prompt}
          placeholder="Optional rules for the model, e.g. Always answer in Spanish. Never break character."
          hint="Added to the system prompt for this character only." />
      </div>`}

      <div class="form-actions">
        ${id && html`<button class="btn danger-ghost" onClick=${remove}><${Icon} name="trash-2" size=${16} />Delete</button>`}
        <span class="spacer"></span>
        <button class="btn ghost" disabled=${saving || !valid} onClick=${() => save(true)}>${id ? 'Save & chat' : 'Create & chat'}</button>
        <button class="btn primary" disabled=${saving || !valid} onClick=${() => save(false)}>${saving ? html`<${Spinner} size=${16} />` : id ? 'Save' : 'Create Character'}</button>
      </div>
    </div>
  </div>`;
}
