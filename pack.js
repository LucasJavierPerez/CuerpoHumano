// Reads the packs that tools/pack.mjs writes: base64 of gzip of a header and meshopt-coded streams.
import {MeshoptDecoder} from 'https://cdn.jsdelivr.net/npm/meshoptimizer@0.25.0/meshopt_decoder.module.js';

// Let input and frames through between chunks of work.
export const breathe = () => globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r));

async function fromBase64(text) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const s = text.trim(), chunk = 1 << 19; // a multiple of 4, so every slice is valid base64 by itself
  const out = new Uint8Array(s.length / 4 * 3 - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0));
  let o = 0;
  for (let i = 0; i < s.length; i += chunk) {
    if (i) await breathe();
    const bin = atob(s.slice(i, i + chunk));
    for (let j = 0; j < bin.length; j++) out[o++] = bin.charCodeAt(j);
  }
  return out;
}

export async function gunzip(bytes) {
  if (globalThis.DecompressionStream) return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return (await import('three/addons/libs/fflate.module.js')).gunzipSync(bytes);
}

const RETRY_AFTER_MS = [600, 2500];

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return await gunzip(await fromBase64(await res.text())); // in the try, so a cut-off body is retried too
    } catch (e) {
      if (attempt === RETRY_AFTER_MS.length) throw e;
      await new Promise((r) => setTimeout(r, RETRY_AFTER_MS[attempt]));
    }
  }
}

export async function fetchPack(url) {
  const bytes = await download(url);
  await MeshoptDecoder.ready;

  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n)));
  const stream = (key) => {
    const [at, length] = header.streams[key];
    return bytes.subarray(4 + n + at, 4 + n + at + length);
  };

  return {
    header,
    vertices(key, count, stride, filter) {
      const out = new Uint8Array(count * stride);
      if (count) MeshoptDecoder.decodeVertexBuffer(out, count, stride, stream(key), filter);
      return out;
    },
    indices(key, count) {
      const out = new Uint32Array(count);
      if (count) MeshoptDecoder.decodeIndexBuffer(new Uint8Array(out.buffer), count, 4, stream(key));
      return out;
    },
  };
}
