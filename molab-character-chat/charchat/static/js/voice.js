// Browser voices: text-to-speech for replies and speech recognition for calls.
// Both run locally in the browser (Web Speech API); no audio goes to the server.
import { speakableText } from './md.js';

export const ttsSupported = 'speechSynthesis' in window;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const sttSupported = !!Recognition;

let voicesCache = [];
export function getVoices() {
  if (!ttsSupported) return [];
  const v = speechSynthesis.getVoices();
  if (v.length) voicesCache = v;
  return voicesCache;
}
if (ttsSupported) {
  getVoices();
  speechSynthesis.addEventListener?.('voiceschanged', getVoices);
}

let speakingId = null;
export function isSpeaking(id) {
  return speakingId === id && ttsSupported && speechSynthesis.speaking;
}

/** Speak text with a character's voice settings. Resolves when finished or cancelled. */
export function speak(text, voice = {}, id = null) {
  return new Promise((resolve) => {
    if (!ttsSupported) return resolve();
    speechSynthesis.cancel();
    const clean = speakableText(text, { skipActions: voice.skip_actions !== false });
    if (!clean) return resolve();
    // Long texts are split into sentences: some engines stop after ~15 seconds.
    const parts = clean.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g) || [clean];
    const chosen = getVoices().find((v) => v.name === voice.name) || null;
    speakingId = id;
    let i = 0;
    const next = () => {
      if (i >= parts.length || speakingId !== id) {
        if (speakingId === id) speakingId = null;
        return resolve();
      }
      const u = new SpeechSynthesisUtterance(parts[i++].trim());
      if (chosen) { u.voice = chosen; u.lang = chosen.lang; }
      u.rate = Number(voice.rate) || 1;
      u.pitch = Number(voice.pitch) || 1;
      u.onend = next;
      u.onerror = () => { speakingId = null; resolve(); };
      speechSynthesis.speak(u);
    };
    next();
  });
}

export function stopSpeaking() {
  speakingId = null;
  if (ttsSupported) speechSynthesis.cancel();
}

/** One-shot recognizer: resolves with the final transcript ('' if nothing heard). */
export function listenOnce({ lang, onInterim } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('Speech recognition is not supported in this browser. Try Chrome, Edge or Safari.'));
    const r = new Recognition();
    r.lang = lang || navigator.language || 'en-US';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let final = '';
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      if (onInterim) onInterim(final + interim);
    };
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') resolve('');
      else reject(new Error(e.error === 'not-allowed' ? 'Microphone permission was denied.' : `Speech recognition error: ${e.error}`));
    };
    r.onend = () => resolve(final.trim());
    listenOnce.current = r;
    r.start();
  });
}
export function stopListening() {
  if (listenOnce.current) {
    try { listenOnce.current.abort(); } catch (_) { /* already stopped */ }
    listenOnce.current = null;
  }
}
