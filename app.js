// Starts Marrow Body Atlas and wires the page's controls to the modules in src/.
import * as THREE from 'three';
import {Body} from './body.js';
import {gunzip} from './pack.js';
import {readWarp, measureFigures} from './src/figure.js';
import {GROUPS, TOURS, displayName} from './content.js';
import {S, adopt, groupParts, selSlug, current, standAs, isSkinDetail} from './src/state.js';
import {$, plain, narrow} from './src/util.js';
import {renderer, scene, canvas, camera, controls, view, redraw, insets, DIRS, skinMat, ghostMat, sharpRatio, aimLights,
  lightTheRoom, loadFailed, measureInsets, setOffset, resize, frameBox, fitAll, boxOf, tween, zoomBy, orbitBy, panBy} from './src/stage.js';
import {fitMask, attach, applyState, applyHover, aimCut} from './src/look.js';
import {buildRail, syncRail, updateCounts, applyPreset} from './src/rail.js';
import {renderCard, refreshNear, refreshLength, cardFocus} from './src/card.js';
import {results, options, showResults, hideResults} from './src/searchbox.js';
import {setSex, selectPart, selectGroup, clearSel, openSlug} from './src/selection.js';
import {setUpQuiz, togglePick, startQuiz, nextQ, answerQ} from './src/quiz.js';
import {startTour, stepTour, endTour} from './src/tours.js';
import {ask, historyOf} from './src/ask.js';
import {setLead, drawLead} from './src/leader.js';

// ---------- Loading ----------
const MODEL = new URL('./model-assets/', import.meta.url);
const FILES = ['skin', 'skeleton', 'organs', 'vessels', 'nervous', 'muscles'];
const LOAD_ERROR = 'No se pudo cargar el cuerpo. Comprueba tu conexión y recarga la página.';

// Muscle: fibres follow the uv channel (a tiling normal map along the fibre direction).
const fibre = new THREE.TextureLoader().load(new URL('muscle-fibre-normal.png', MODEL).href, redraw, undefined, () => {});
fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping; fibre.repeat.set(64, 64); fibre.colorSpace = THREE.NoColorSpace; fibre.anisotropy = 4;

async function load() {
  const request = fetch(new URL('parts.json', MODEL)), warpRequest = fetch(new URL('female-warp.json', MODEL));
  lightTheRoom();  // the slowest part of starting, so it runs while the files are on their way
  const res = await request; if (!res.ok) throw new Error(`parts.json: ${res.status}`);
  const data = await res.json();
  $('#credit').textContent = data.credit ? 'Anatomía: modelado por Claude; piel de Blender Studio Human Base Meshes (CC0).' : '';
  adopt(data.parts);
  const warped = await warpRequest; if (!warped.ok) throw new Error(`female-warp.json: ${warped.status}`);
  const warp = await readWarp(await warped.json(), gunzip);
  measureFigures(S.parts, warp);
  standAs(S.sex);
  fitMask(); buildRail();
  applyPreset('atlas');
  fitAll(false);
  $('#loadbar').style.width = '25%';
  const body = S.body = new Body(renderer, S.parts, fibre);
  body.setWarp(warp);
  body.setFigure(S.sex === 'female'); body.setMorph(S.sex === 'female' ? 1 : 0);
  for (const item of await body.loadPreview(new URL('preview.pack.txt', MODEL))) attach(item.part, item);
  if (!S.parts.some((p) => p.mesh)) throw new Error('The preview pack matches none of the parts');
  $('#loadbar').style.width = '100%';
  scene.add(body.group);
  // Not awaited: the body is usable while the programs for the other looks compile.
  body.warm([body.solid, body.muscle, body.clear, skinMat, ghostMat], camera, scene).catch((e) => console.warn('Could not precompile', e));
  applyState(); updateCounts();
  $('#loading').hidden = true;
  S.ready = true;
  if (location.hash.length > 1) openSlug(location.hash.slice(1));
  document.documentElement.dataset.state = 'preview';
  // The coarse body is whole and usable; each system sharpens as its detail arrives.
  if ((await Promise.all(FILES.map(loadDetail))).every(Boolean)) document.documentElement.dataset.state = 'sharp';
}
let detailLoading = 0;
async function loadDetail(name) {
  detailLoading++;
  try {
    await S.body.loadDetail(name, new URL(`${name}.pack.txt`, MODEL));
    if (S.sel) S.sel.anchor = null;
    redraw();
    return true;
  } catch (e) {
    console.warn('Could not load detail', name, e);
    addEventListener('online', () => loadDetail(name), {once: true});
    return false;
  } finally { detailLoading--; }
}

// ---------- Card ----------
$('#card').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const {act, opt, part, group, q} = b.dataset;
  if (act === 'more') { S.sel.showAll = true; renderCard(); }
  else if (act === 'close') { S.quiz = null; if (S.sel?.tour) endTour(); else clearSel(); }
  else if (act === 'cut') toggleCut();
  else if (act === 'prev') stepTour(-1);
  else if (act === 'next') stepTour(1);
  else if (act === 'quiz') startQuiz();
  else if (act === 'quizsetup') setUpQuiz();
  else if (b.dataset.pick) togglePick(b.dataset.pick);
  else if (act === 'qnext') nextQ();
  else if (opt) answerQ(+opt);
  else if (part) { S.tour = null; selectPart(S.byId.get(part)); }
  else if (group) selectGroup(GROUPS.find((g) => g.name === group), group === 'Riñones' || group === 'Pulmones' ? null : S.sel?.part?.side);
  else if (q) ask(q);
});
$('#card').addEventListener('submit', (e) => { e.preventDefault(); const q = e.target.q.value.trim(); if (q) ask(q, historyOf(S.sel)); });

// The heart opens from the front, the brain from the side at the midline.
function toggleCut() {
  const s = S.sel, open = !s.cut;
  s.cut = open ? {axis: s.group.cut, at: 0.5} : null;
  if (open) {
    aimCut();
    const view = s.group.cut === 0 ? 'side' : 'front';
    setView(view);
    frameBox(boxOf(s.ids), DIRS[view], 900, 1.5);
  }
  renderCard(); applyState();
}
$('#card').addEventListener('input', (e) => { if (e.target.name === 'depth') { S.sel.cut.at = +e.target.value; aimCut(); } });

// ---------- Rail ----------
function switchSex(v) {
  if (v === S.sex) return;
  // A part with a twin in the other figure hands over to it; one without closes.
  const picked = S.sel ? [...S.sel.ids].map((id) => S.byId.get(id)).filter((p) => p.sex && p.sex !== v) : [];
  const clash = picked.some((p) => !p.twin);
  const choosing = S.quiz?.setup, inQuiz = clash && S.quiz && !S.quiz.done && !choosing;
  if (clash && !inQuiz && !choosing) clearSel();
  const before = S.sel?.ids.size ? boxOf(S.sel.ids).getCenter(new THREE.Vector3()) : null;
  setSex(v);
  if (choosing) setUpQuiz();
  else if (inQuiz) { if (S.quiz.answer == null) S.quiz.i--; nextQ(); }  // swap an unanswerable question, keep the score
  else if (S.sel?.kind === 'group') {
    const ps = groupParts(S.sel.group, S.sel.side);
    Object.assign(S.sel, {list: ps, ids: new Set(ps.map((p) => p.id)), anchor: null});
    renderCard(); applyState();
  } else if (S.sel && picked.length) {
    S.sel.ids = new Set([...S.sel.ids].map((id) => current(S.byId.get(id)).id));
    if (S.sel.part) S.sel.part = current(S.sel.part);
    if (S.sel.kind === 'quiz') S.quiz.options = S.quiz.options.map(current);
    if (S.sel.list) S.sel.list = S.sel.list.map(current);
    applyState();
  }
  if (S.sel?.cut) aimCut();
  // The view follows what is selected as it moves into the other figure.
  if (before && !inQuiz && S.sel?.ids.size) {
    const shift = boxOf(S.sel.ids).getCenter(new THREE.Vector3()).sub(before);
    tween(controls.target.clone().add(shift), camera.position.clone().add(shift), 700);
  }
  refreshNear(); refreshLength();
}
$('#presets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) applyPreset(b.dataset.p); });
$('#sexsw').addEventListener('click', (e) => { const v = e.target.closest('[data-sex]')?.dataset.sex; if (v && S.ready) switchSex(v); });
$('#systems').addEventListener('click', (e) => {
  const b = e.target.closest('.sys'); if (!b) return; const k = b.dataset.sys;
  if (S.visible.has(k)) S.visible.delete(k); else { S.visible.add(k); if (k === 'muscular') S.muscleSide = null; }
  syncRail(); applyState(); refreshNear();
});
$('#tours').addEventListener('click', (e) => {
  cardFocus.next = e.detail === 0;
  const b = e.target.closest('.tour');
  if (b?.dataset.quiz) setUpQuiz();
  else if (b) { S.quiz = null; startTour(TOURS.find((t) => t.name === b.dataset.tour)); }
});

// A mouse wheel moves the phone layout's rows sideways; they show no scrollbar to drag.
for (const row of ['#layers', '#tours']) $(row).addEventListener('wheel', (e) => {
  const el = e.currentTarget;
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth || !narrow()) return;
  el.scrollLeft += e.deltaY; e.preventDefault();
}, {passive: false});

// ---------- Search ----------
function choose(hit) {
  if (!hit) return;
  results.hits = []; results.hi = 0; $('#q').value = ''; hideResults(); $('#q').blur(); S.tour = null;
  if (hit.ask) return ask(hit.ask);
  if (hit.g) return selectGroup(hit.g, null);
  const p = hit.p;
  selectPart(p.side === 'left' ? (S.parts.find((x) => x.mesh && x.side === 'right' && plain(x.name) === plain(p.name)) || p) : p);
}
$('#q').addEventListener('input', () => { results.hits = options($('#q').value); results.hi = 0; showResults(); });
$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { results.hi = Math.min(results.hi + 1, results.hits.length - 1); showResults(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { results.hi = Math.max(results.hi - 1, 0); showResults(); e.preventDefault(); }
  else if (e.key === 'Enter' && results.hits.length) { cardFocus.next = true; choose(results.hits[results.hi]); }
  else if (e.key === 'Escape') { $('#q').value = ''; results.hits = []; results.hi = 0; hideResults(); }
});
$('#results').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) choose(results.hits[+b.dataset.i]); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.search')) hideResults(); });

// ---------- Views ----------
const setView = (name) => { for (const x of document.querySelectorAll('#views button[data-v]')) x.setAttribute('aria-pressed', x.dataset.v === name); };
function setHelp(open) {
  const pop = $('#helppop'), btn = $('#helpbtn');
  pop.hidden = !open;
  btn.setAttribute('aria-pressed', open);
  btn.setAttribute('aria-expanded', open);
}
$('#views').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'helpbtn') { setHelp($('#helppop').hidden); return; }
  const {v, act} = b.dataset;
  if (act === 'zoom-in') { setView(null); zoomBy(0.75); return; }
  if (act === 'zoom-out') { setView(null); zoomBy(1 / 0.75); return; }
  if (!v) return;
  setView(v === 'fit' ? null : v);
  if (v === 'fit') { if (S.sel) clearSel(); else fitAll(true); }
  else if (S.sel?.ids.size) frameBox(boxOf(S.sel.ids), DIRS[v]);
  else fitAll(true, DIRS[v]);
});
$('#helpclose').addEventListener('click', () => setHelp(false));
document.addEventListener('pointerdown', (e) => { if (!$('#helppop').hidden && !e.target.closest('#helppop, #helpbtn')) setHelp(false); });
let gesture = false;
controls.addEventListener('end', () => { gesture = false; });
controls.addEventListener('change', () => { if (gesture) { view.refit = false; view.fitDir = null; } });
controls.addEventListener('start', () => { gesture = true; setView(null); view.anim = null; });

// ---------- Pointer ----------
const skinOf = (p) => current(S.parts.find((q) => q.base === 'Skin' && (!p.sex || q.sex === p.sex)));
const pointer = new THREE.Vector2();
const pickable = ({part: p, material}) =>  !p.glassy && (material === p.mat || material === S.body.section);
function pick(x, y) {
  if (!S.body?.items.length) return null;
  return S.body.pick(pointer.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera, pickable);
}
let down = null, hoverTimer = 0;
// A tap is the primary pointer, left button, with no second finger joining it.
canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary && e.button === 0 ? {id: e.pointerId, x: e.clientX, y: e.clientY} : null; });
canvas.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointerup', (e) => {
  if (down?.id !== e.pointerId) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 6) return;
  if (S.quiz && !S.quiz.done) return;
  const p = pick(e.clientX, e.clientY);
  if (p) { S.tour = null; S.quiz = null; selectPart(isSkinDetail(p) ? skinOf(p) : p, {fly: false}); }
  else if (S.sel && !S.sel.tour) clearSel();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || (S.quiz && !S.quiz.done)) return;
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    let p = pick(e.clientX, e.clientY);
    if (p && isSkinDetail(p)) p = skinOf(p);
    const id = p ? p.id : null;
    const tip = $('#tip');
    if (p) { tip.textContent = displayName(p.name); tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; tip.hidden = false; canvas.style.cursor = 'pointer'; }
    else { tip.hidden = true; canvas.style.cursor = ''; }
    if (id !== S.hoverId) { S.hoverId = id; applyHover(); }
  }, 40);
});
canvas.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); $('#tip').hidden = true; if (S.hoverId) { S.hoverId = null; applyHover(); } });
addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select, [contenteditable]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (!$('#helppop').hidden) { setHelp(false); return; }
    S.quiz = null; if (S.sel?.tour) endTour(); else if (S.sel) clearSel();
    return;
  }
  if (e.key === '?') { e.preventDefault(); setHelp($('#helppop').hidden); return; }
  if (e.key === '/') { e.preventDefault(); $('#q').focus(); return; }
  if (e.key === '+' || e.key === '=') { e.preventDefault(); setView(null); zoomBy(0.75); return; }
  if (e.key === '-' || e.key === '_') { e.preventDefault(); setView(null); zoomBy(1 / 0.75); return; }
  if (e.key === '0') { e.preventDefault(); setView(null); if (S.sel) clearSel(); else fitAll(true); return; }
  if (S.sel?.tour && !e.shiftKey && e.key === 'ArrowRight') { stepTour(1); return; }
  if (S.sel?.tour && !e.shiftKey && e.key === 'ArrowLeft') { stepTour(-1); return; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); setView(null); e.shiftKey ? panBy(-1, 0) : orbitBy(-0.22, 0); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); setView(null); e.shiftKey ? panBy(1, 0) : orbitBy(0.22, 0); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setView(null); e.shiftKey ? panBy(0, 1) : orbitBy(0, -0.16); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); setView(null); e.shiftKey ? panBy(0, -1) : orbitBy(0, 0.16); }
});

// ---------- Loop ----------
// A device that can't keep 25 frames a second while the body moves gets fewer pixels until it is still again,
// and gets them back once it keeps up.
const SLOW_FRAME_MS = 40, SLOW_FRAMES = 8, FAST_FRAME_MS = 18, FAST_FRAMES = 90;
const STILL_MS = 150;  // OrbitControls reports single frames of no movement in the middle of slow drags and flings
let lastMove = -Infinity, lastFrame = 0, slowFrames = 0, fastFrames = 0, motionScale = 1;
function paceMotion(now, moved) {
  if (moved) lastMove = now;
  const active = now - lastMove < STILL_MS, took = now - lastFrame;
  lastFrame = now;
  if (active && view.moving && !detailLoading) {
    slowFrames = took > SLOW_FRAME_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    fastFrames = took < FAST_FRAME_MS ? fastFrames + 1 : 0;
    if (slowFrames >= SLOW_FRAMES) {
      motionScale = Math.max(0.5, motionScale * 0.75);
      slowFrames = fastFrames = 0;
    } else if (fastFrames >= FAST_FRAMES) {
      motionScale = Math.min(1, motionScale / 0.75);
      fastFrames = 0;
    }
  } else if (!active) {
    if (view.moving) view.dirty = true;  // one last frame, sharp and in full detail
    slowFrames = fastFrames = 0;
  }
  view.moving = active;
  const full = sharpRatio(), ratio = active ? Math.max(Math.min(1, full), full * motionScale) : full;
  if (renderer.getPixelRatio() !== ratio) { renderer.setPixelRatio(ratio); view.dirty = true; }
}
// OrbitControls applies wheel and pinch inside its own handlers, so the update() in the frame can't report them.
let cameraMoved = false;
controls.addEventListener('change', () => { cameraMoved = true; });
function frame(now) {
  requestAnimationFrame(frame);
  view.morph?.(now);
  const flying = !!view.anim || !!view.morph;
  if (view.anim) view.anim(now);
  controls.update();
  const moved = cameraMoved;
  cameraMoved = false;
  paceMotion(now, moved || flying);
  if (!view.dirty && !moved && !view.anim) return;
  S.body?.update(camera, view.moving);
  aimLights();
  renderer.render(scene, camera);
  view.dirty = false; drawLead();
}
addEventListener('resize', resize);
new ResizeObserver(() => { const before = insets.b; measureInsets(); if (before !== insets.b) { setOffset(); view.dirty = true; if (!S.sel && narrow() && view.refit) fitAll(false, view.fitDir); } }).observe($('#rail'));
new ResizeObserver(() => { if (!S.sel) return; const before = insets.b; measureInsets(); if (before !== insets.b) { setOffset(); view.dirty = true; } }).observe($('#card'));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyState);
new MutationObserver(applyState).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

// ---------- Start ----------
addEventListener('hashchange', () => { const s = location.hash.slice(1); if (s && (!S.sel || selSlug() !== s)) openSlug(s); });
setLead('');
resize();
requestAnimationFrame(frame);
(window.__demoCopy?.sample ?? ((p) => p))(window.claude?.use?.('sample'))?.then((s) => { S.sample = s; if (!s) return; $('#q').placeholder = 'Buscar o preguntar a Claude'; $('#q').setAttribute('aria-label', 'Buscar estructuras o preguntar a Claude'); if (S.sel?.kind === 'part') $('#ask').hidden = false; }).catch(() => {});
// The environment map lives only on the GPU, so it has to be made again.
canvas.addEventListener('webglcontextrestored', () => { lightTheRoom(); redraw(); });
load().catch((e) => { console.warn(e); loadFailed(LOAD_ERROR); });
