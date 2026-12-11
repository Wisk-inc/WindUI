// fetch() over an anywidget message channel. Used when the app runs inside a notebook output:
// the browser cannot reach the app server (it runs inside the notebook's sandbox), so every
// request is sent to the notebook kernel, which performs it on 127.0.0.1 and streams the
// response back. Responses are real Response objects, so SSE parsing, .json() and .blob() work.
//
// Messages (all carry ns: 'cc'):
//   browser -> kernel  {t:'req', id, method, url, headers} + optional body buffer
//                      {t:'abort', id}
//   kernel -> browser  {t:'head', id, status, statusText, headers}
//                      {t:'chunk', id} + one buffer with body bytes
//                      {t:'end', id} | {t:'error', id, error}

let seq = 0;

function toBytes(buf) {
  if (!buf) return new Uint8Array(0);
  if (buf instanceof Uint8Array) return buf.slice();
  if (buf instanceof DataView) return new Uint8Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  if (ArrayBuffer.isView(buf)) return new Uint8Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  return new Uint8Array(buf.slice(0));
}

async function bodyBuffers(body) {
  if (body == null) return [];
  if (typeof body === 'string') return [new TextEncoder().encode(body).buffer];
  if (body instanceof Blob) return [await body.arrayBuffer()];
  if (body instanceof ArrayBuffer) return [body];
  if (ArrayBuffer.isView(body)) return [body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength)];
  if (body instanceof URLSearchParams) return [new TextEncoder().encode(body.toString()).buffer];
  throw new TypeError('Unsupported request body for the notebook bridge');
}

function plainHeaders(h) {
  const out = {};
  if (!h) return out;
  if (h instanceof Headers) {
    h.forEach((v, k) => { out[k] = v; });
  } else {
    for (const [k, v] of Object.entries(h)) out[k] = String(v);
  }
  return out;
}

export function createBridgeFetch(model) {
  const pending = new Map();

  const onMsg = (msg, buffers) => {
    if (!msg || msg.ns !== 'cc' || !msg.id) return;
    const p = pending.get(msg.id);
    if (!p) return;
    if (msg.t === 'head') {
      p.head = true;
      p.resolve(new Response(p.stream, { status: msg.status, statusText: msg.statusText || '', headers: msg.headers || {} }));
    } else if (msg.t === 'chunk') {
      try { p.controller.enqueue(toBytes(buffers && buffers[0])); } catch (_) { /* consumer gone */ }
    } else if (msg.t === 'end') {
      pending.delete(msg.id);
      try { p.controller.close(); } catch (_) { /* already closed */ }
    } else if (msg.t === 'error') {
      pending.delete(msg.id);
      const err = new TypeError(msg.error || 'Request failed');
      if (!p.head) p.reject(err);
      else try { p.controller.error(err); } catch (_) { /* closed */ }
    }
  };
  model.on('msg:custom', onMsg);

  async function bridgeFetch(url, init = {}) {
    const id = `r${Date.now().toString(36)}${(++seq).toString(36)}`;
    const method = (init.method || 'GET').toUpperCase();
    const headers = plainHeaders(init.headers);
    const buffers = await bodyBuffers(init.body);
    if (typeof url !== 'string') url = String(url);
    if (!url.startsWith('/')) throw new TypeError('The notebook bridge only serves app-relative URLs');
    return new Promise((resolve, reject) => {
      let controller;
      const stream = new ReadableStream({
        start(c) { controller = c; },
        cancel() {
          if (pending.has(id)) {
            pending.delete(id);
            model.send({ ns: 'cc', t: 'abort', id });
          }
        },
      });
      const entry = { resolve, reject, controller, stream, head: false };
      pending.set(id, entry);
      if (init.signal) {
        const abort = () => {
          if (!pending.has(id)) return;
          pending.delete(id);
          model.send({ ns: 'cc', t: 'abort', id });
          const err = new DOMException('The request was aborted.', 'AbortError');
          if (!entry.head) reject(err);
          else try { controller.error(err); } catch (_) { /* closed */ }
        };
        if (init.signal.aborted) return abort();
        init.signal.addEventListener('abort', abort, { once: true });
      }
      model.send({ ns: 'cc', t: 'req', id, method, url, headers }, undefined, buffers);
    });
  }

  bridgeFetch.dispose = () => {
    model.off('msg:custom', onMsg);
    for (const p of pending.values()) {
      const err = new TypeError('The notebook widget was closed');
      if (!p.head) p.reject(err);
      else try { p.controller.error(err); } catch (_) { /* closed */ }
    }
    pending.clear();
  };
  return bridgeFetch;
}
