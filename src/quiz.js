// Name that structure.
import {SYSTEMS, GROUPS, displayName, plainName} from '../content.js';
import {S, shown, sexOK, groupParts, stopAnswer} from './state.js';
import {fitAll, measureInsets, setOffset, showShift} from './stage.js';
import {$} from './util.js';
import {hideResults} from './searchbox.js';
import {applyState} from './look.js';
import {applyPreset} from './rail.js';
import {renderCard} from './card.js';
import {afterSelect} from './selection.js';

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Fair questions only: no numbered series, sheets of tendon, deep minor branches or tiny nuclei.
const OBSCURE = /^discs$|symphysis|^teeth$|rami|plexus|retinacul|trunk$|tree$|arch|sinus|network|intermedius|minimus|brevis|profundus|inteross|lumbrical|alaeque|anguli|labii|supercilii|epigastric|thoraco|antebrachial|cutaneous|hemiazygos|azygos|dural|aqueduct|mammillary|fornix|pallidus|putamen|caudate|habenula|papillary|pyramids|pelvis of kidney|duct$|sacral|lumbar (arteries|veins)|intercostal (arteries|veins|nerves)|spinal (arteries|nerve)|cauda|gluteal nerve|occipital (nerve|artery)|auricular|thyrocervical|iliohypogastric|ilioinguinal|cervical plexus|dorsal rami|cardiac veins|veins$|anterior jugular|thoracic (artery|vein)|flocculus|dentate|colliculus|geniculate|interthalamic|red nucleus|nigra|subthalamic|olive|pyramid|peduncle|septum|commissure|capsule|choroid|rootlets|filum|ciliary|chordae|ligament|epicardial|papilla|appendages|junction|accessory|cystic|caudate lobe|of larynx|^(superior|inferior|lateral|medial) (rectus|oblique)$|^cornea$|^pupil$|vermis|^pons$|parathyroid|taeniae|terminal ileum|trochlear|epicranial|omohyoid|semispinalis|fibular nerve|maxillary|internal iliac|facial vein|extensor indicis|abductor pollicis|uterine (artery|cavity)|ovarian|paraurethral|fimbriae|cervical canal|hymen|prepuce|clitoris|labium|mons|vestibul|perineal|ischiocavernosus|bulbospongiosus|epididym/i;
// Every structure the learner chose. A named group is asked whole, small and obscure parts included.
export function quizPool(pick = S.quizPick) {
  const named = new Set(GROUPS.filter((g) => pick.has(`group:${g.name}`)).flatMap((g) => groupParts(g)));
  const fair = (p) => p.size > (p.kind ? 0.08 : 0.03) && !/\d/.test(p.name) && !OBSCURE.test(plainName(p.name));
  const wanted = (p) => named.has(p) || (fair(p) && (pick.size ? pick.has(`layer:${p.sys}`) : shown(p)));
  const seen = new Set();
  return S.parts.filter((p) => p.mesh && p.sys !== 'skin' && sexOK(p) && p.side !== 'left' && wanted(p))
    .filter((p) => { const k = displayName(p.name); if (seen.has(k)) return false; seen.add(k); return true; });
}
const MIN = 2;  // fewer isn't a quiz; wrong answers come from elsewhere when a choice has under four
export function quizChoices() {
  const layers = SYSTEMS.filter((s) => s.key !== 'skin').map((s) => ({key: `layer:${s.key}`, name: s.name}));
  const groups = GROUPS.filter((g) => !g.sex || g.sex === S.sex).map((g) => ({key: `group:${g.name}`, name: g.name}));
  const enough = (c) => quizPool(new Set([c.key])).length >= MIN;
  return {layers: layers.filter(enough), groups: groups.filter(enough)};
}
export function setUpQuiz() {
  if (!S.ready) return;
  S.tour = null;
  S.quiz = {setup: true, choices: quizChoices()};
  for (const k of S.quizPick) if (![...S.quiz.choices.layers, ...S.quiz.choices.groups].some((c) => c.key === k)) S.quizPick.delete(k);
  stopAnswer(); hideResults();
  showPicked();
  measureInsets(); setOffset(); showShift();
  fitAll(true);
}
function showPicked() {
  const pool = quizPool();
  S.quiz.count = pool.length;
  S.sel = {ids: new Set(S.quizPick.size ? pool.map((p) => p.id) : []), title: 'Cuestionario', kind: 'quiz'};
  renderCard(); applyState();
}
export function togglePick(key) {
  if (key === 'showing') S.quizPick.clear();
  else if (!S.quizPick.delete(key)) S.quizPick.add(key);
  const scroll = $('#card').scrollTop;
  showPicked();
  $('#card').scrollTop = scroll;
}
export function startQuiz() {
  if (!S.ready) return; S.tour = null;
  if (quizPool().length < MIN) { S.quizPick.clear(); applyPreset('atlas'); }
  S.quiz = {i: -1, right: 0, total: Math.min(10, quizPool().length), asked: new Set(), missed: []}; nextQ();
}
export function nextQ() {
  const z = S.quiz; z.i++; z.answer = null;
  const pool = quizPool(), fresh = pool.filter((p) => !z.asked.has(displayName(p.name)));
  if (z.i >= z.total || !fresh.length) { z.total = z.i; z.done = true; S.sel = {ids: new Set(), title: 'Cuestionario', kind: 'quiz'}; renderCard(); applyState(); fitAll(true); return; }
  const p = fresh[Math.floor(Math.random() * fresh.length)]; z.asked.add(displayName(p.name));
  const wide = pool.length < 4 ? quizPool(new Set(['layer:' + p.sys, 'layer:skeletal'])).filter((q) => !pool.some((r) => displayName(r.name) === displayName(q.name))) : [];
  const same = shuffle(pool.filter((q) => q !== p && q.sys === p.sys)), other = shuffle(pool.filter((q) => q !== p && q.sys !== p.sys));
  z.options = shuffle([p, ...[...same, ...other, ...shuffle(wide)].slice(0, 3)]);
  S.sel = {ids: new Set([p.id]), title: 'Cuestionario', kind: 'quiz', part: p};
  afterSelect({hash: false});
}
export function answerQ(i) {
  const z = S.quiz; if (z.answer != null) return; z.answer = i;
  if (z.options[i] === S.sel.part) z.right++; else z.missed.push(S.sel.part);
  renderCard();
}
