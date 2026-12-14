// Guided tours.
import {S, sexOK} from './state.js';
import {plain} from './util.js';
import {DIRS} from './stage.js';
import {syncRail} from './rail.js';
import {afterSelect, clearSel, setSex} from './selection.js';

export function startTour(t) {
  if (!S.ready) return;
  if (t.sex) setSex(t.sex);
  const stops = t.stops.filter((st) => { const re = new RegExp(st.match, 'i'); return S.parts.some((p) => p.sys !== 'skin' && sexOK(p) && p.mesh && re.test(plain(p.name))); });
  if (!stops.length) return clearSel();
  S.tour = {...t, stops, i: 0}; showStop();
}
export function stepTour(d) {
  if (!S.tour) return; const n = S.tour.i + d;
  if (n >= S.tour.stops.length) return endTour();
  if (n < 0) return; S.tour.i = n; showStop();
}
export function endTour() { S.tour = null; clearSel(); }
function showStop() {
  const t = S.tour, st = t.stops[t.i], re = new RegExp(st.match, 'i');
  let ps = S.parts.filter((p) => p.sys !== 'skin' && sexOK(p) && p.mesh && re.test(plain(p.name)));
  // In a limb, one side is enough: the card and the camera then have one thing to point at.
  const limb = ps.filter((p) => p.side && Math.abs((p.figure?.male ?? p).centroid[0]) > 0.12 * S.H);
  if (limb.length && limb.length === ps.filter((p) => p.side).length && ps.some((p) => p.side === 'right')) ps = ps.filter((p) => p.side !== 'left');
  if (!ps.length) { t.stops.splice(t.i, 1); if (t.i >= t.stops.length) return endTour(); return showStop(); }
  for (const p of ps) S.visible.add(p.sys); syncRail();
  S.sel = {ids: new Set(ps.map((p) => p.id)), title: st.title, kind: 'tour', tour: t, list: ps};
  afterSelect({dir: st.view || t.view ? DIRS[st.view || t.view] : null, hash: false});
}
