// Minimal, safe markdown for chat messages. Everything is HTML-escaped first,
// then a small set of formatting is re-introduced, so model output can never
// inject markup. Roleplay convention: *actions* render as italics.

const cache = new Map();
const MAX_CACHE = 600;

// A *single-asterisk* span: no asterisk inside, and not glued to a word on either side.
const EM_STAR = /(^|[^*\w\\])\*(?=[^\s*])([^*\n]*?[^\s*\\]|[^*\n])\*(?![*\w])/g;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s) {
  // s is already escaped
  const codes = [];
  s = s.replace(/`([^`\n]+)`/g, (_, c) => {
    codes.push(`<code>${c}</code>`);
    return `\u0001${codes.length - 1}\u0001`;
  });
  s = s.replace(/\*\*\*(?=\S)([^\n]*?\S)\*\*\*/g, '<strong><em>$1</em></strong>');
  s = s.replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__(?=\S)([^\n]*?\S)__/g, '<strong>$1</strong>');
  // *actions*, innermost first, so an action that quotes one still works: *says "*hi*" softly*
  for (let i = 0, prev = null; i < 4 && s !== prev; i++) {
    prev = s;
    s = s.replace(EM_STAR, '$1<em>$2</em>');
  }
  s = s.replace(/(^|[^\w\\])_(?=[^\s_])([^_\n]*?[^\s_\\])_(?![\w])/g, '$1<em>$2</em>');
  s = s.replace(/~~(?=\S)([^\n]*?\S)~~/g, '<del>$1</del>');
  s = s.replace(/\bhttps?:\/\/[^\s<>"')\]]+[^\s<>"')\].,;:!?]/g, (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${url}</a>`);
  s = s.replace(/\\([*_~`\\])/g, '$1');
  return s.replace(/\u0001(\d+)\u0001/g, (_, i) => codes[+i]);
}

function blocks(src) {
  const lines = src.split('\n');
  const out = [];
  let para = [];
  let list = null; // { type: 'ul'|'ol', items: [] }
  let quote = [];

  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) out.push(`<${list.type}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote>${blocks(quote.join('\n'))}</blockquote>`);
    quote = [];
  };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if (/^\u0000\d+\u0000$/.test(line.trim())) { flushAll(); out.push(line.trim()); continue; }
    if (!line.trim()) { flushAll(); continue; }
    if ((m = line.match(/^&gt;\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }
    flushQuote();
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { flushAll(); out.push(`<h${m[1].length + 2}>${inline(m[2])}</h${m[1].length + 2}>`); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) { flushAll(); out.push('<hr>'); continue; }
    if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) { flushPara(); if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ' ' + line.trim(); continue; }
    flushList();
    para.push(line);
  }
  flushAll();
  return out.join('');
}

export function renderMarkdown(src) {
  src = src || '';
  const hit = cache.get(src);
  if (hit !== undefined) return hit;
  const codeBlocks = [];
  let s = src.replace(/\r\n?/g, '\n');
  s = s.replace(/```[^\n`]*\n?([\s\S]*?)(?:```|$)/g, (_, code) => {
    codeBlocks.push(`<pre><code>${esc(code.replace(/\n$/, ''))}</code></pre>`);
    return `\n\u0000${codeBlocks.length - 1}\u0000\n`;
  });
  s = blocks(esc(s)).replace(/\u0000(\d+)\u0000/g, (_, i) => codeBlocks[+i]);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(src, s);
  return s;
}

/** Plain text for speech: drop *actions* (optional) and markdown symbols. */
export function speakableText(src, { skipActions = true } = {}) {
  let s = (src || '').replace(/```[\s\S]*?```/g, ' ').replace(/\*\*([^*\n]+)\*\*/g, '$1');
  for (let i = 0, prev = null; skipActions && i < 4 && s !== prev; i++) {
    prev = s;
    s = s.replace(EM_STAR, '$1 ');
  }
  return s.replace(/[*_~`#>]/g, ' ').replace(/\s+/g, ' ').trim();
}
