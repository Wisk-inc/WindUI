// Settings: account, preferences, generation defaults, muted words, data, model.
import {
  html, useState, useEffect, useStore, store, setStore, api, toast, toastError, confirmDialog, savePrefs, download, pickFile,
  refreshCharacters, refreshChats, refreshPersonas, cls, navigate, useRoute,
} from '../lib.js';
import { Icon, Toggle, Slider, Segmented, Field, Spinner } from '../ui.js';
import { importCharacterCard } from './create.js';
import { editProfile } from './profile.js';

const TABS = [
  ['account', 'Account', 'user'], ['preferences', 'Preferences', 'palette'], ['generation', 'Generation', 'sliders-horizontal'],
  ['muted', 'Muted words', 'volume-x'], ['data', 'Data', 'archive'], ['model', 'Model', 'cpu'],
];

export function SettingsPage() {
  const { hash } = useRoute();
  const tab = TABS.some((t) => t[0] === hash) ? hash : 'account';
  const go = (t) => navigate(`/settings#${t}`, { replace: true });
  return html`<div class="page settings-page">
    <header class="form-head"><h1>Settings</h1></header>
    <div class="settings-layout">
      <nav class="settings-nav" role="tablist">
        ${TABS.map(([k, l, i]) => html`<button role="tab" aria-selected=${tab === k ? 'true' : 'false'} class=${cls('settings-tab', tab === k && 'active')}
          onClick=${() => go(k)}><${Icon} name=${i} size=${18} />${l}</button>`)}
      </nav>
      <div class="settings-body">
        ${tab === 'account' && html`<${Account} />`}
        ${tab === 'preferences' && html`<${Preferences} />`}
        ${tab === 'generation' && html`<${Generation} />`}
        ${tab === 'muted' && html`<${Muted} />`}
        ${tab === 'data' && html`<${Data} />`}
        ${tab === 'model' && html`<${Model} />`}
      </div>
    </div>
  </div>`;
}

function Account() {
  const s = useStore();
  return html`<section class="settings-card">
    <h2>Account</h2>
    <div class="kv"><span>Display name</span><b>${s.profile.display_name || '—'}</b></div>
    <div class="kv"><span>Username</span><b>@${s.profile.username}</b></div>
    <div class="kv"><span>Personas</span><b>${s.personas.length}</b></div>
    <div class="row gap">
      <button class="btn primary small" onClick=${editProfile}>Edit profile</button>
      <button class="btn ghost small" onClick=${() => navigate('/profile?tab=personas')}>Manage personas</button>
    </div>
  </section>`;
}

function Preferences() {
  const s = useStore();
  const p = s.prefs;
  return html`<section class="settings-card">
    <h2>Preferences</h2>
    <div class="field"><span class="field-label">Theme</span>
      <${Segmented} value=${p.theme} onChange=${(v) => savePrefs({ theme: v })} options=${[
        { value: 'dark', label: 'Dark', icon: 'moon' }, { value: 'light', label: 'Light', icon: 'sun' }, { value: 'system', label: 'System', icon: 'cpu' }]} /></div>
    <div class="field"><span class="field-label">Text size</span>
      <${Segmented} value=${p.font_size} onChange=${(v) => savePrefs({ font_size: v })} options=${[
        { value: 'sm', label: 'Small' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Large' }]} /></div>
    <div class="field"><span class="field-label">Message layout</span>
      <${Segmented} value=${p.chat_layout} onChange=${(v) => savePrefs({ chat_layout: v })} options=${[
        { value: 'classic', label: 'Classic' }, { value: 'stacked', label: 'Stacked' }]} /></div>
    <${Toggle} label="Press Enter to send" hint="Shift+Enter adds a new line. On phones Enter always adds a new line." checked=${p.enter_to_send}
      onChange=${(v) => savePrefs({ enter_to_send: v })} />
    <${Toggle} label="Show the model's thinking" hint="When thinking is on, show the reasoning above replies (collapsed)." checked=${p.show_reasoning}
      onChange=${(v) => savePrefs({ show_reasoning: v })} />
    <${Toggle} label="Read replies aloud automatically" checked=${p.autoplay_voice} onChange=${(v) => savePrefs({ autoplay_voice: v })} />
  </section>`;
}

function Generation() {
  const s = useStore();
  const [g, setG] = useState({ ...s.gen });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setG((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setBusy(true);
    try {
      const r = await api('/api/settings', { method: 'PATCH', body: { gen: g } });
      setStore({ gen: r.gen });
      toast('Generation defaults saved', 'success');
    } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!(await confirmDialog({ title: 'Reset generation settings?', body: 'All generation defaults go back to the recommended values.', confirm: 'Reset' }))) return;
    const r = await api('/api/settings', { method: 'PATCH', body: { reset_gen: true } });
    setStore({ gen: r.gen });
    setG({ ...r.gen });
  };
  const maxCtx = s.status.max_model_len || 131072;
  return html`<section class="settings-card">
    <h2>Generation defaults</h2>
    <p class="muted small">Used by every chat unless a chat's Style or its own generation settings override them.</p>
    <${Toggle} label="Think before replying" hint="Prefills a <think> block so the model plans its reply first. Slower, often more coherent."
      checked=${g.reasoning === 'on'} onChange=${(on) => set('reasoning')(on ? 'on' : 'off')} />
    ${g.reasoning === 'on' && html`<${Slider} label="Thinking budget (extra tokens)" min=${256} max=${4096} step=${64} value=${g.reasoning_budget} onChange=${set('reasoning_budget')} />`}
    <${Slider} label="Temperature" min=${0} max=${2} step=${0.05} value=${g.temperature} onChange=${set('temperature')} />
    <${Slider} label="Min P" min=${0} max=${0.5} step=${0.01} value=${g.min_p} onChange=${set('min_p')} />
    <${Slider} label="Top P" min=${0.5} max=${1} step=${0.01} value=${g.top_p} onChange=${set('top_p')} />
    <${Slider} label="Top K" min=${0} max=${200} step=${1} value=${g.top_k} onChange=${set('top_k')} format=${(x) => (x ? x : 'off')} />
    <${Slider} label="Repetition penalty" min=${1} max=${1.5} step=${0.01} value=${g.repetition_penalty} onChange=${set('repetition_penalty')} />
    <${Slider} label="Frequency penalty" min=${0} max=${1} step=${0.01} value=${g.frequency_penalty} onChange=${set('frequency_penalty')} />
    <${Slider} label="Presence penalty" min=${0} max=${1} step=${0.01} value=${g.presence_penalty} onChange=${set('presence_penalty')} />
    <${Slider} label="Max reply length (tokens)" min=${64} max=${2048} step=${16} value=${g.max_tokens} onChange=${set('max_tokens')} />
    <${Slider} label="Context size (tokens)" min=${2048} max=${maxCtx} step=${1024} value=${Math.min(g.context_size, maxCtx)}
      onChange=${set('context_size')} hint=${`The server allows up to ${maxCtx.toLocaleString()} tokens.`} />
    <div class="field"><span class="field-label">Prompt format</span>
      <${Segmented} value=${g.template} onChange=${set('template')} options=${[
        { value: 'llama3', label: 'Llama 3' }, { value: 'chatml', label: 'ChatML' }, { value: 'server', label: 'Server template' }]} />
      <span class="hint">Llama 3 is right for Vulpecula. "Server template" lets the model server format messages (any model).</span></div>
    <${Field} label="System prompt" multiline rows=${5} mono value=${g.system_prompt} onInput=${set('system_prompt')} max=${4000}
      placeholder="Leave empty for the built-in roleplay prompt. Use {{char}} and {{user}}."
      hint="The opening instruction. Character details, persona, memories and guidelines are added after it automatically." />
    <div class="row end gap">
      <button class="btn ghost small" onClick=${reset}>Reset to recommended</button>
      <button class="btn primary small" disabled=${busy} onClick=${save}>Save</button>
    </div>
  </section>`;
}

function Muted() {
  const s = useStore();
  const [words, setWords] = useState([...s.mutedWords]);
  const [w, setW] = useState('');
  const persist = async (list) => {
    setWords(list);
    try {
      const r = await api('/api/settings', { method: 'PATCH', body: { muted_words: list } });
      setStore({ mutedWords: r.muted_words });
    } catch (e) { toastError(e); }
  };
  const add = () => {
    const v = w.trim();
    if (v && !words.includes(v)) persist([...words, v]);
    setW('');
  };
  return html`<section class="settings-card">
    <h2>Muted words</h2>
    <p class="muted small">Characters will avoid these words in every chat (the model is prevented from generating them). Up to 100 words.</p>
    <div class="row gap">
      <input class="input" placeholder="Add a word or phrase" value=${w} maxLength=${40} onInput=${(e) => setW(e.target.value)}
        onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
      <button class="btn primary small" disabled=${!w.trim() || words.length >= 100} onClick=${add}>Add</button>
    </div>
    <div class="chips wrap">
      ${words.map((x) => html`<span class="chip static">${x}<button class="chip-x" aria-label=${`Unmute ${x}`} onClick=${() => persist(words.filter((y) => y !== x))}>
        <${Icon} name="x" size=${13} /></button></span>`)}
      ${!words.length && html`<span class="muted small">No muted words.</span>`}
    </div>
  </section>`;
}

function Data() {
  const [busy, setBusy] = useState(false);
  const restore = async (replace) => {
    const file = await pickFile('.json,application/json');
    if (!file) return;
    if (replace && !(await confirmDialog({ title: 'Replace everything?', body: 'All current characters, chats and settings will be replaced by the backup.', confirm: 'Replace', danger: true }))) return;
    setBusy(true);
    try {
      const r = await api(`/api/restore?replace=${replace ? 1 : 0}`, { method: 'POST', raw: file, headers: { 'Content-Type': 'application/json' } });
      await Promise.all([refreshCharacters(), refreshChats(), refreshPersonas()]);
      toast(`Restored ${r.restored.characters || 0} characters and ${r.restored.chats || 0} chats`, 'success');
    } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  return html`<section class="settings-card">
    <h2>Your data</h2>
    <p class="muted small">Everything is stored on the machine running the notebook. Cloud notebook sessions can be reset, so download a backup now and then.</p>
    <div class="stack">
      <button class="btn primary" onClick=${() => download('/api/backup')}><${Icon} name="download" size=${16} />Download backup</button>
      <button class="btn ghost" disabled=${busy} onClick=${() => restore(false)}><${Icon} name="upload" size=${16} />Restore backup (merge)</button>
      <button class="btn ghost" disabled=${busy} onClick=${() => restore(true)}><${Icon} name="rotate-ccw" size=${16} />Restore backup (replace all)</button>
      <button class="btn ghost" onClick=${importCharacterCard}><${Icon} name="file-json" size=${16} />Import character card (.json / .png)</button>
    </div>
  </section>`;
}

function Model() {
  const s = useStore();
  const [st, setSt] = useState(s.status);
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    setBusy(true);
    try { const r = await api('/api/status'); setSt(r); setStore({ status: r }); } catch (e) { toastError(e); } finally { setBusy(false); }
  };
  useEffect(() => { refresh(); }, []);
  return html`<section class="settings-card">
    <h2>Model</h2>
    <div class="kv"><span>Status</span><b class=${st.ready ? 'ok' : 'warn'}>${st.ready ? 'Ready' : 'Not ready'}</b></div>
    <div class="kv"><span>Model</span><b>${st.label || st.model || '—'}</b></div>
    <div class="kv"><span>Server model id</span><b class="mono">${st.model || '—'}</b></div>
    <div class="kv"><span>Backend</span><b>${st.backend}</b></div>
    <div class="kv"><span>Max context</span><b>${st.max_model_len ? st.max_model_len.toLocaleString() + ' tokens' : '—'}</b></div>
    <div class="kv"><span>Token counting</span><b>${st.exact_tokens ? 'Exact (model tokenizer)' : 'Estimated'}</b></div>
    <div class="kv"><span>Replies in progress</span><b>${st.generating || 0}</b></div>
    ${!st.ready && st.error && html`<p class="form-error small">${st.error}</p>`}
    <p class="muted small">The model is started by the notebook. While it loads, the rest of the app already works.</p>
    <button class="btn ghost small" disabled=${busy} onClick=${refresh}>${busy ? html`<${Spinner} size=${14} />` : html`<${Icon} name="refresh-cw" size=${15} />`}Refresh</button>
  </section>`;
}
