// Selecting, clearing, linking to a selection and switching sex.
import * as THREE from 'three';
import {GROUPS, displayName} from '../content.js';
import {S, forgetGroups, standAs, current, sexOK, isSkinDetail, groupParts, partSlug, selSlug, stopAnswer} from './state.js';
import {$, plain, slug} from './util.js';
import {canvas, morphTo, DIRS, boxOf, bestDir, frameBox, fitAll, measureInsets, setOffset, showShift} from './stage.js';
import {fitMask, applyState} from './look.js';
import {syncRail, buildRail, updateCounts} from './rail.js';
import {renderCard} from './card.js';
import {hideResults} from './searchbox.js';
import {drawLead} from './leader.js';

export function setSex(v) {
  if (v === S.sex) return; S.sex = v;
  forgetGroups();
  const pressed = document.activeElement?.dataset?.sex;
  standAs(v); S.body?.setFigure(v === 'female'); morphTo(v === 'female' ? 1 : 0);
  if (S.sel) S.sel.anchor = null;
  fitMask(); buildRail(); updateCounts(); applyState();
  if (pressed) $(`#systems [data-sex="${pressed}"]`)?.focus();
}

export function selectPart(p, opts = {}) {
  S.quiz = null;
  if (!p) return;
  p = current(p);
  if (!sexOK(p)) setSex(p.sex);
  if (!S.visible.has(p.sys)) { S.visible.add(p.sys); syncRail(); }
  S.sel = {ids: new Set([p.id]), title: displayName(p.name), kind: 'part', part: p};
  afterSelect(opts);
}
export function selectGroup(g, side, opts = {}) {
  S.quiz = null;
  if (g.sex && g.sex !== S.sex) setSex(g.sex);
  if (g.cut != null) side = null;  // what can be cut open is cut whole
  // A small paired structure (an eye, its muscles) reads better one side at a time.
  if (!side && g.oneSide) side = 'right';
  const ps = groupParts(g, side); if (!ps.length) return;
  for (const p of ps) S.visible.add(p.sys);
  syncRail();
  S.sel = {ids: new Set(ps.map((p) => p.id)), title: g.name, kind: 'group', group: g, side, list: ps};
  afterSelect(opts);
}
// Look from the structure's own side, so a right-side part isn't seen through the left half of the head.
function profileDir(ids) {
  const x = boxOf(ids).getCenter(new THREE.Vector3()).x;
  return x < -0.005 ? DIRS.side.clone().setX(-DIRS.side.x) : DIRS.side;
}
const SMALL = 0.09;  // an eye or a gland: come closer, or it is a dot in the head
export function afterSelect({frame = true, hash = true, dir, fly = true, keepAsking = false} = {}) {
  // The brain reads best in profile, the way every atlas draws it.
  const inHead = [...S.sel.ids].map((id) => S.byId.get(id)).every((p) => p && p.sys === 'nervous' && p.region === 'Cabeza' && !/^(eye|lens|cornea|iris|pupil|ciliary body|retina)$/i.test(plain(p.name)));
  // Reproductive organs are taught from the front, as every atlas draws them.
  const repro = [...S.sel.ids].every((id) => S.byId.get(id)?.sys === 'reproductive');
  if (!dir && fly) dir = inHead ? profileDir(S.sel.ids) : repro ? DIRS.front : bestDir(S.sel.ids);
  if (!keepAsking) stopAnswer();
  const vk = dir && Object.keys(DIRS).find((k) => DIRS[k].equals(dir));
  for (const x of document.querySelectorAll('#views button[data-v]')) x.setAttribute('aria-pressed', !!dir && x.dataset.v === vk);
  hideResults();
  renderCard(); applyState(); measureInsets(); setOffset();
  showShift();
  if (frame && S.sel.part?.sys === 'skin') fitAll(true, dir);
  else if (frame) { const bx = boxOf(S.sel.ids), c = bx.getCenter(new THREE.Vector3()), m = S.sel.kind === 'quiz' ? 0.42 : bx.getSize(new THREE.Vector3()).length() < SMALL ? 0.06 : 0.12;
    bx.expandByPoint(c.clone().addScalar(m / 2)).expandByPoint(c.clone().addScalar(-m / 2)); frameBox(bx, dir, 900, S.sel.kind === 'quiz' ? 1.25 : 1.9); }
  if (hash && !['tour', 'quiz', 'answer'].includes(S.sel.kind)) history.replaceState(null, '', '#' + selSlug());
  else if (S.sel.kind === 'quiz' || S.sel.kind === 'answer') history.replaceState(null, '', location.pathname + location.search);
}
export function clearSel() {
  S.quiz = null; S.tour = null;
  S.sel = null;
  if ($('#card').contains(document.activeElement)) canvas.focus({preventScroll: true});
  $('#card').hidden = true; $('#rail').hidden = false; stopAnswer();
  applyState(); measureInsets(); setOffset();
  showShift();
  history.replaceState(null, '', location.pathname + location.search);
  fitAll(true); drawLead();
}

// A question's card starts on what was selected; showParts lights what Claude picks while it answers.
export function showAnswer(question, past, about) {
  stopAnswer();
  S.quiz = null; S.tour = null;
  S.sel = {ids: new Set(about.map((p) => p.id)), title: question, kind: 'answer', question, history: past, list: about, text: ''};
  hideResults();
  history.replaceState(null, '', location.pathname + location.search);
  renderCard(); applyState(); measureInsets(); setOffset(); showShift();
}
export function showParts(ps, sex, dir) {
  if (sex && sex !== S.sex) setSex(sex);
  for (const p of ps) S.visible.add(p.sys);
  syncRail();
  Object.assign(S.sel, {ids: new Set(ps.map((p) => p.id)), list: ps, anchor: null});
  afterSelect({dir, hash: false, keepAsking: true});
}

export function openSlug(s) {
  if (/^(atrium|ventricle)-of-heart$/.test(s)) s = `right-${s}`;  // older links had no side
  const named = S.parts.filter((x) => x.mesh && !isSkinDetail(x) && partSlug(x) === s), exact = named.find(sexOK) || named[0];
  if (exact) return selectPart(exact);
  const g = GROUPS.find((x) => slug(x.name) === s && groupParts(x).length > 1);
  if (g) return selectGroup(g, null);
  const alike = S.parts.filter((x) => x.mesh && slug(displayName(x.name)) === s);
  let p = alike.find((x) => x.side !== 'left') || alike[0];
  if (p && isSkinDetail(p)) p = S.parts.find((x) => x.base === 'Skin');
  if (p) selectPart(p);
}
