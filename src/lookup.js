// Turning names Claude uses into structures. Importable without a DOM.
import {GROUPS, displayName} from '../content.js';
import {S, groupParts, isSkinDetail} from './state.js';
import {fold, plain} from './util.js';
import {search} from './searchbox.js';

// Names to choose from for a phrase: groups and parts, in search order, with the groups' members.
export function findNames(query) {
  const hits = search(query);
  return (hits.length ? hits : byWords(query)).map((h) => h.g
    ? {name: h.g.name, group: true, parts: [...new Set(groupParts(h.g).map((p) => displayName(p.name)))]}
    : {name: displayName(h.p.name), layer: h.p.sys, ...(h.p.side ? {paired: true} : {}), ...(h.p.sex ? {sex: h.p.sex} : {})});
}

// When the phrase isn't in any name ("lumbar vertebrae", "piriformis muscle"): the names sharing most of its words.
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter((w) => w && !/^(muscles?|musculos?|bones?|huesos?|the|of|in|de|del|la|el|los|las|en)$/.test(w))
  .map((w) => w.replace(/ae$/, 'a').replace(/(?<=..[^s])s$/, ''));
function byWords(query) {
  const want = words(query), seen = new Set(), out = [];
  const score = (name) => { const has = words(name); return want.filter((w) => has.includes(w)).length; };
  for (const g of GROUPS) { const n = score(g.name); if (n && groupParts(g).length > 1) out.push({g, n}); }
  for (const p of S.parts) {
    const name = displayName(p.name);
    if (isSkinDetail(p) || (p.twin && p.sex !== S.sex) || seen.has(name)) continue;
    seen.add(name);
    const n = score(name); if (n) out.push({p, n});
  }
  const most = Math.max(0, ...out.map((h) => h.n));
  return out.filter((h) => h.n === most).slice(0, 12);
}

// The parts behind a list of exact names, "Left femur" or "Femur" alike. side narrows paired structures.
export function resolveNames(names, side) {
  const found = [], unknown = [];
  let figure = null;
  for (const raw of names) {
    const m = String(raw).trim().match(/^(?:(left|right) )?(.+)$/i);
    if (!m) continue;
    let name = m[2].toLowerCase();
    // "Female pelvis" asks for that figure's version of a shared name.
    const asked = name.match(/^(female|male) (.+)$/);
    if (asked && !S.parts.some((p) => plain(p.name).toLowerCase() === name) && !GROUPS.some((x) => x.name.toLowerCase() === name)) { figure = asked[1]; name = asked[2]; }
    const named = (p) => [displayName(p.name), plain(p.name), p.name].some((n) => n.toLowerCase() === name || n.toLowerCase() === String(raw).trim().toLowerCase());
    const g = GROUPS.find((x) => x.name.toLowerCase() === name);
    let ps = g ? S.parts.filter((p) => g.sex && p.sex === g.sex && g.re.test(plain(p.name))) : [];
    if (g && !g.sex) ps = groupParts(g);
    if (!g) ps = S.parts.filter((p) => !isSkinDetail(p) && named(p));
    // A left or right in the name is the part's own for the heart's chambers, and a side for everything else.
    const want = side || m[1]?.toLowerCase();
    if (want && ps.some((p) => p.side === want)) ps = ps.filter((p) => !p.side || p.side === want);
    if (ps.length) found.push(...ps); else unknown.push(raw);
  }
  // One set at a time: the first sexed part decides which.
  const sex = found.find((p) => p.sex && !p.twin)?.sex ?? figure ?? undefined, want = sex ?? S.sex;
  const parts = found.map((p) => (p.twin && p.sex !== want ? p.twin : p)).filter((p) => !p.sex || p.sex === want);
  return {parts: [...new Set(parts)], unknown, sex};
}
