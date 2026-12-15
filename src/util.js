// Small helpers with no state. Importable without a DOM.
import {SYSTEMS, plainName} from '../content.js';

export const $ = (s) => document.querySelector(s);

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const SYS = Object.fromEntries(SYSTEMS.map((s) => [s.key, s]));
export const mode = () => innerWidth <= 600 ? 'phone' : innerWidth <= 1060 ? 'mid' : 'wide';
export const narrow = () => mode() === 'phone';

export const fmtLen = (m) => m >= 0.1 ? `${(m * 100).toFixed(0)} cm` : m >= 0.01 ? `${(m * 100).toFixed(1)} cm` : `${(m * 1000).toFixed(0)} mm`;
// Names and group membership never change once loaded, and search and selection ask for them thousands of times.
const plainNames = new Map();
export function plain(n) {
  if (!plainNames.has(n)) plainNames.set(n, plainName(n));
  return plainNames.get(n);
}
export const titleCase = (n) => n.charAt(0).toUpperCase() + n.slice(1);
