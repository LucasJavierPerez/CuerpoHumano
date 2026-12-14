// The line from the card to the selected structure.
import * as THREE from 'three';
import {S} from './state.js';
import {$, mode, narrow} from './util.js';
import {camera, boxOf} from './stage.js';

// The leader touches the structure itself: the surface point nearest the middle of its bounds.
function anchorOf(s) {
  const ps = [...s.ids].map((id) => S.byId.get(id)).filter((p) => p?.mesh).sort((a, b) => b.size - a.size);
  const c = boxOf(s.ids).getCenter(new THREE.Vector3());
  const p = ps[0]; if (!p) return c;
  const target = ps.length > 1 ? new THREE.Vector3(...p.centroid) : c;
  return S.body.closestVertex(p.mesh, target, new THREE.Vector3());
}
const v3 = new THREE.Vector3();
const leadPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
const leadDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
leadDot.setAttribute('r', '3.5');
$('#lead').append(leadPath, leadDot);
let lastLead = null;
export function setLead(d, x = 0, y = 0) {
  if (d === lastLead) return;
  lastLead = d;
  leadPath.style.display = leadDot.style.display = d ? '' : 'none';
  if (!d) return;
  leadPath.setAttribute('d', d); leadDot.setAttribute('cx', x); leadDot.setAttribute('cy', y);
}
export function drawLead() {
  if (!S.sel?.ids.size || S.sel.cut || S.sel.part?.sys === 'skin' || S.quiz?.setup || $('#card').hidden) return setLead('');
  // Anchor on the visible selected structure nearest the box centre.
  if (!S.sel.anchor) S.sel.anchor = anchorOf(S.sel);
  v3.copy(S.sel.anchor).project(camera);
  const x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight;
  if (v3.z > 1 || x < -50 || x > innerWidth + 50) return setLead('');
  const card = $('#card').getBoundingClientRect(), h2 = $('#card h2')?.getBoundingClientRect();
  let d;
  if (narrow()) { const ty = card.top; d = `M${x} ${y}V${ty}`; }
  else if (mode() === 'mid') { const ty = h2 ? h2.top + 18 : card.top + 40, ex = card.right; d = `M${x} ${y}L${ex + 26} ${ty}H${ex}`; }
  else { const ty = h2 ? h2.top + 18 : card.top + 40, ex = card.left; const kx = ex - 26; d = `M${x} ${y}L${kx} ${ty}H${ex}`; }
  setLead(d, x, y);
}
