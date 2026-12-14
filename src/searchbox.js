// Finding structures by name, and the list of results under the box.
import {SYNONYMS, GROUPS, displayName} from '../content.js';
import {S, groupParts, sexOK, isSkinDetail} from './state.js';
import {$, esc, plain, SYS} from './util.js';

export const results = {hits: [], hi: 0};

export function search(q) {
  q = q.trim().toLowerCase(); if (q.length < 2) return [];
  const terms = [q]; for (const [a, b] of SYNONYMS) if (a.startsWith(q) || q.startsWith(a)) terms.push(b);
  const out = [], seen = new Set();
  for (const g of GROUPS) {
    const n = g.name.toLowerCase();
    if (!terms.some((t) => n.includes(t)) || groupParts(g).length < 2) continue;
    const score = terms.some((t) => n.startsWith(t)) ? -1 : n.includes(q) ? 0.3 : 0.6;
    out.push({g, score, sex: g.sex}); seen.add(n);
  }
  for (const p of S.parts) {
    if (isSkinDetail(p) || !p.mesh || (p.twin && !sexOK(p))) continue;
    const n = plain(p.name).toLowerCase(); if (seen.has(n)) continue;
    const score = terms.reduce((s, t, i) => { const at = n.indexOf(t); return at < 0 ? s : Math.min(s, (at === 0 ? 0 : at > 0 && n[at - 1] === ' ' ? 1 : 2) + (i ? 0.5 : 0) + n.length / 200); }, 99);
    if (score < 99) { out.push({p, score, sex: p.sex}); seen.add(n); }
  }
  out.sort((a, b) => a.score - b.score);
  // The set on show comes first, so typing a shared word doesn't switch Male/Female by surprise.
  // The other set keeps a row for its best whole-word match.
  const other = out.filter((h) => h.sex && h.sex !== S.sex), own = out.filter((h) => !other.includes(h));
  return [...own.slice(0, other[0]?.score < 2 ? 7 : 8), ...other].slice(0, 8);
}
// With Claude to ask, a question is a row of its own: first when it reads like one, else last.
const QUESTION = /\?$|^(show|why|what|how|where|which|who|when|can|does|do|is|are|explain|tell)\b/i;
export function options(q) {
  const found = search(q);
  q = q.trim();
  if (!S.sample || q.length < 2) return found;
  const row = {ask: q};
  return QUESTION.test(q) ? [row, ...found] : [...found.slice(0, 7), row];
}

export function showResults() {
  const {hits, hi} = results;
  const r = $('#results');
  if (!hits.length) { r.hidden = !$('#q').value.trim() || $('#q').value.trim().length < 2; $('#rail').classList.toggle('searching', !r.hidden); r.innerHTML = '<button disabled>No match. Try another word.</button>'; announceResults(); return; }
  r.innerHTML = hits.map((h, i) => h.ask ? `<button role="option" tabindex="-1" id="hit${i}" data-i="${i}" aria-selected="${i === hi}" class="askrow"><span>Ask Claude “${esc(h.ask)}”</span></button>`
    : h.g ? `<button role="option" tabindex="-1" id="hit${i}" data-i="${i}" aria-selected="${i === hi}"><span>${esc(h.g.name)}</span><small>${groupParts(h.g).length} parts${h.g.sex && h.g.sex !== S.sex ? ` · ${h.g.sex}` : ''}</small></button>`
    : `<button role="option" tabindex="-1" id="hit${i}" data-i="${i}" aria-selected="${i === hi}"><span>${esc(displayName(h.p.name))}</span><small>${esc(SYS[h.p.sys].name)}${h.p.sex && h.p.sex !== S.sex ? ` · ${h.p.sex}` : ''}</small></button>`).join('');
  r.hidden = false; $('#rail').classList.add('searching'); announceResults();
}
function announceResults() {
  const {hits, hi} = results;
  const open = !$('#results').hidden, q = $('#q');
  q.setAttribute('aria-expanded', open);
  if (open && hits.length) q.setAttribute('aria-activedescendant', `hit${hi}`); else q.removeAttribute('aria-activedescendant');
  const said = !open ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : 'No match. Try another word.';
  if ($('#qstatus').textContent !== said) $('#qstatus').textContent = said;
}
export function hideResults() { $('#results').hidden = true; $('#rail').classList.remove('searching'); announceResults(); }
