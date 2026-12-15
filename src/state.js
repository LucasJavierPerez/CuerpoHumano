// Everything the modules share, and the questions asked of it. Importable without a DOM.
import {SYSTEMS, GROUPS, displayName} from '../content.js';
import {STRUCTURES} from '../structures.js';
import {plain, slug} from './util.js';

export const S = {
  parts: [],
  byId: new Map(),
  H: 1.7,            // the taller figure's height; both are framed to it, so the difference shows
  body: null,        // the renderer, once the packs arrive
  visible: new Set(SYSTEMS.map((s) => s.key)),
  muscleSide: null,  // 'right' in the atlas split
  sex: 'male',       // the figure on show: parts with a sex belong to it, everything else is shared
  sel: null,         // {ids: Set, title, kind, part? | group?, list? | tour? | question?}
  quiz: null,
  tour: null,
  quizPick: new Set(),  // what to quiz on: 'layer:<key>' and 'group:<name>'; empty is what is showing
  hoverId: null,
  sample: null,      // asking Claude, where the page may
  asking: null,      // the AbortController of the question in flight
  ready: false,
};

// Takes the records of parts.json and adds what the app knows about each.
export function adopt(records) {
  S.parts = records.map((p, i) => ({...p, idx: i}));
  S.byId = new Map(S.parts.map((p) => [p.id, p]));
  forgetGroups();
  S.H = Math.max(...S.parts.map((p) => p.max[1])) || 1.7;
  for (const p of S.parts) {
    p.info = STRUCTURES[p.base];
    if (!p.info) throw new Error(`structures.js has no entry for ${p.base}`);
    p.sys = p.info.system;
    p.size = Math.max(p.max[0] - p.min[0], p.max[1] - p.min[1], p.max[2] - p.min[2]);
    p.region = region(p);
  }
  // A female variant and the male part it stands in for are one structure to the learner.
  for (const p of S.parts) if (p.variantOf) { p.twin = S.byId.get(p.variantOf); p.twin.twin = p; }
}

// Once a figure is measured, every part's bounds follow the one on show.
export function standAs(sex) {
  for (const p of S.parts) if (p.figure) {
    Object.assign(p, p.figure[sex]);
    p.size = Math.max(p.max[0] - p.min[0], p.max[1] - p.min[1], p.max[2] - p.min[2]);
  }
}
// The version of a part that belongs to the figure on show.
export const current = (p) => (p.twin && !sexOK(p) ? p.twin : p);
// The parts of the skin that are its colour rather than a structure of their own.
export const isSkinDetail = (p) => p.sys === 'skin' && p.base !== 'Skin';
// The skin layer is real skin over everything. It clears to glass while something beneath it is selected.
export function skinIsSolid() {
  if (!S.visible.has('skin')) return false;
  const first = S.sel?.ids.values().next().value;
  return first === undefined || S.byId.get(first).sys === 'skin';
}

function region(p) {
  const [x, y] = [p.centroid[0], p.centroid[1] / S.H];
  if (p.sys === 'reproductive') return y < 0.65 ? 'Pelvis' : 'Tórax';
  if (p.sys === 'skin') return 'Cuerpo completo'; const ax = Math.abs(x) / S.H;
  // Long limb structures bunch their vertices at the far end, so judge them by the middle of their extent.
  const mid = (p.min[1] + p.max[1]) / 2 / S.H;
  if (y > 0.87) return 'Cabeza';
  if (y > 0.82 && ax < 0.06) return 'Cuello';
  if (y > 0.76 && ax > 0.085) return 'Hombro';
  if (ax > 0.1 && y > 0.45 && y <= 0.76) { if (mid > 0.645) return 'Brazo'; if (mid > 0.605) return 'Codo'; if (mid > 0.532) return 'Antebrazo'; return 'Mano'; }
  if (ax > 0.13 && y > 0.4) return 'Mano';
  if (y > 0.7) return 'Tórax';
  if (y > 0.565) return 'Abdomen';
  if (y > 0.47) return 'Pelvis';
  if (y > 0.31) return 'Muslo'; if (y > 0.27) return 'Rodilla'; if (y > 0.06) return 'Pierna'; return 'Pie';
}

export const sexOK = (p) => !p.sex || p.sex === S.sex;
const inGroup = (g, p) => g.re.test(plain(p.name)) && (!g.sys || g.sys === p.sys) && (!g.kind || g.kind === p.kind) && p.sys !== 'skin' && (g.sex ? p.sex === g.sex : sexOK(p));
const groupMembers = new Map();  // for the set on show: cleared when it changes
export function membersOf(g) {
  if (!groupMembers.has(g)) groupMembers.set(g, S.parts.filter((q) => inGroup(g, q)));
  return groupMembers.get(g);
}
export function groupsOf(p) { return GROUPS.filter((g) => { const m = membersOf(g); return m.length > 1 && m.includes(p); }); }
export function groupParts(g, side) { return membersOf(g).filter((q) => !side || !q.side || q.side === side); }
export const forgetGroups = () => groupMembers.clear();

export function shown(p) {
  if (!S.visible.has(p.sys) || !sexOK(p)) return false;
  if (p.sys === 'muscular' && S.muscleSide && p.side && p.side !== S.muscleSide) return false;
  return true;
}

// Name slugs, with -left for left parts and -part where a group has the same name.
export function partSlug(p) {
  const s = slug(displayName(p.name));
  return s + (p.side === 'left' ? '-left' : '') + (GROUPS.some((g) => slug(g.name) === s) ? '-part' : '');
}

export function uniqueNames(ps) { const seen = new Set(); return ps.filter((p) => { const k = plain(p.name).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); }

export function stopAnswer() { S.asking?.abort(); S.asking = null; }
export const selSlug = () => S.sel.kind === 'part' ? partSlug(S.sel.part) : slug(S.sel.title);
