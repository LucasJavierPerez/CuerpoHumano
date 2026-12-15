// The layers, presets and tour list.
import {SYSTEMS, TOURS} from '../content.js';
import {S, sexOK} from './state.js';
import {$, esc, plain} from './util.js';
import {applyState} from './look.js';
import {refreshNear} from './card.js';

export const PRESETS = {
  skin: {cover: true},  // puts skin over whatever is showing, so taking it off goes back there
  atlas: {on: ['muscular', 'skeletal', 'cardio', 'respiratory', 'digestive', 'urinary', 'nervous', 'glands', 'reproductive'], side: 'right'},
  muscle: {on: ['muscular'], side: null},
  organs: {on: ['cardio', 'respiratory', 'digestive', 'urinary', 'nervous', 'glands', 'reproductive', 'skeletal'], side: null, faint: true},
  bones: {on: ['skeletal'], side: null},
};

export function buildRail() {
  const counts = {};
  for (const p of S.parts) if (sexOK(p)) counts[p.sys] = (counts[p.sys] || 0) + 1;
  for (const b of document.querySelectorAll('#sexsw button')) b.setAttribute('aria-pressed', b.dataset.sex === S.sex);
  $('#systems').innerHTML = SYSTEMS.filter((s) => counts[s.key]).map((s) => `<li><button class="sys" data-sys="${s.key}" aria-pressed="${S.visible.has(s.key)}" style="--c:${s.colour}" title="${esc(s.blurb)}"><i></i><span>${esc(s.name)}</span><small>${s.key === 'skin' ? '' : counts[s.key]}</small><b></b></button></li>`).join('');
  const live = TOURS.filter((t) => t.stops.filter((st) => S.parts.some((p) => p.sys !== 'skin' && new RegExp(st.match, 'i').test(plain(p.name)))).length >= 3);
  $('#tours').innerHTML = `<button class="tour quizbtn" data-quiz="1"><strong>¿Qué estructura es?</strong><span>Un cuestionario de diez preguntas sobre los grupos que elijas.</span></button>` + live.map((t) => `<button class="tour" data-tour="${esc(t.name)}"><strong>${esc(t.name)}</strong><span>${esc(t.blurb)}</span></button>`).join('');
}
export function updateCounts() { $('#count').textContent = `${S.parts.filter((p) => p.mesh && p.sys !== 'skin' && sexOK(p)).length} estructuras`; }
export function syncRail() {
  for (const b of document.querySelectorAll('.sys')) b.setAttribute('aria-pressed', S.visible.has(b.dataset.sys));
  for (const b of document.querySelectorAll('.presets button')) {
    const pr = PRESETS[b.dataset.p];
    if (pr.cover) { b.setAttribute('aria-pressed', S.visible.has('skin')); continue; }
    b.setAttribute('aria-pressed', (!S.visible.has('muscular') || pr.side === S.muscleSide) && pr.on.length === S.visible.size && pr.on.every((s) => S.visible.has(s)));
  }
}

export function applyPreset(k) {
  const pr = PRESETS[k];
  if (pr.cover) S.visible.add('skin');
  else { S.visible.clear(); pr.on.forEach((s) => S.visible.add(s)); S.muscleSide = pr.side; }
  syncRail(); applyState(); refreshNear();
}
