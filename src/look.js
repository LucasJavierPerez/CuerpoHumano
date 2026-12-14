// Turns the state into what is drawn: which parts show, as themselves or as glass.
import * as THREE from 'three';
import {S, shown, sexOK, skinIsSolid, isSkinDetail} from './state.js';
import {plain} from './util.js';
import {boxOf, skinMat, ghostMat, ghostFor, redraw} from './stage.js';

// Skin: the glass outline fades over the external genitals of the set on show, so they read through it
// cleanly instead of being drawn twice.
export function fitMask() {
  const ext = S.parts.filter((p) => p.sys === 'reproductive' && p.sex === S.sex && /penis|testis|epididym|scrot|labium|mons|clitoris|vestibule of vagina/i.test(p.name));
  if (!ext.length) { skinMat.uniforms.maskR.value.set(0, 0, 0); return; }
  const mn = [0, 1, 2].map((k) => Math.min(...ext.map((p) => p.min[k]))), mx = [0, 1, 2].map((k) => Math.max(...ext.map((p) => p.max[k])));
  skinMat.uniforms.maskC.value.set((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2 + 0.015);
  skinMat.uniforms.maskR.value.set(Math.max(0.06, (mx[0] - mn[0]) * 0.9), Math.max(0.07, (mx[1] - mn[1]) * 0.75), 0.07);
}

const SHINY = /^(whites of eyes|irises|pupils)$/i;
export function attach(p, item) {
  p.mesh = item;
  const c = new THREE.Color(p.info.colour);
  // Neighbouring structures get slightly different tones, the way an engraver separates them.
  const h = [...p.name].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  if (p.sys !== 'skin') c.offsetHSL(0, 0, ((h % 1000) / 1000 - 0.5) * 0.06);
  const wet = /cardio|digestive|urinary|respiratory|glands|reproductive/.test(p.sys);
  let roughness = p.sys === 'skin' ? (SHINY.test(p.name) ? 0.22 : 0.62) : wet ? 0.42 : p.sys === 'skeletal' ? 0.72 : 0.58;
  p.mat = item.solid;
  // The cornea is clear: drawn as a faint glass dome so the iris and pupil show through, and never the thing a tap lands on.
  if (/^cornea$/i.test(plain(p.name))) { p.glassy = true; p.mat = S.body.clear; roughness = 0.04; }
  p.tint = c;
  S.body.setLook(p, c, roughness);
  item.material = p.mat;
}

const probe = Object.assign(document.createElement('i'), {hidden: true}); probe.style.color = 'var(--glass)'; document.body.append(probe);
// The chambers are modelled as the space inside, so an open heart is drawn without them.
const CAST = /^(left|right) (atrium|ventricle) of heart$/i;
// A cut keeps what is behind it, seen from the side it is made from.
export function aimCut() {
  const {cut, ids} = S.sel;
  const box = [...ids].map((id) => S.byId.get(id));
  const k = cut.axis, lo = Math.min(...box.map((p) => p.min[k])), hi = Math.max(...box.map((p) => p.max[k]));
  const at = cut.at === 0.5 && k === 0 ? 0 : hi + (lo - hi) * cut.at;  // halfway through the brain is exactly the midline
  S.body.plane.normal.set(k === 0 ? -1 : 0, 0, k === 2 ? -1 : 0);
  S.body.plane.constant = at;
  redraw();
}
const CLOSE = 0.3;  // metres across
export function applyState() {
  const focus = S.sel && S.sel.ids.size;
  const selSys = focus ? S.byId.get([...S.sel.ids][0])?.sys : null;
  // Up close, dozens of glass layers pile up into noise, so each is drawn fainter.
  ghostMat.uniforms.strength.value = focus && boxOf(S.sel.ids).getSize(new THREE.Vector3()).length() < CLOSE ? 0.55 : 1;
  const ink = getComputedStyle(probe).color || '#3b4250';
  ghostMat.uniforms.color.value.set(ink); skinMat.uniforms.color.value.set(ink);
  const solidSkin = skinIsSolid();
  skinMat.uniforms.opacity.value = focus ? 0.22 : 0.42;
  for (const p of S.parts) {
    const o = p.mesh; if (!o) continue;
    if (p.sys === 'skin') {
      // With the layer off, a glass outline still shows where the body ends.
      o.visible = sexOK(p) && (solidSkin || !isSkinDetail(p));
      o.material = solidSkin ? p.mat : skinMat;
      continue;
    }
    const inSel = focus && S.sel.ids.has(p.id);
    if (solidSkin) { o.visible = false; continue; }  // all of it is underneath
    if (inSel) { o.visible = !S.sel.cut || !CAST.test(p.name); o.material = S.sel.cut && !p.glassy ? S.body.section : p.mat; }
    else if (!shown(p)) o.visible = false;
    else if (focus) { const g = ghostFor(p.sys, selSys); o.visible = !!g; o.material = g || ghostMat; }
    else { o.visible = true; o.material = p.mat; }
  }
  applyHover();
}
export function applyHover() {
  const p = S.hoverId != null && S.byId.get(S.hoverId);
  if (p && p.tint && (p.mesh.material === p.mat || p.mesh.material === S.body.section)) S.body.highlight(p, p.tint, 0.28);
  else S.body?.highlight(null);
  redraw();
}
