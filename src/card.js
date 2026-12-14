// The card for what is selected: a structure, a group, a tour stop or a quiz question.
import {QUESTIONS, displayName} from '../content.js';
import {S, shown, groupsOf, uniqueNames} from './state.js';
import {$, esc, plain, titleCase, fmtLen, mode, SYS} from './util.js';

const X = '<svg viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12"/></svg>';
const SEND = '<button type="submit" aria-label="Ask"><svg viewBox="0 0 16 16"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg></button>';
export const cardFocus = {next: false};  // set when the keyboard opened the card

const partChip = (p) => `<button class="chip" data-part="${esc(p.id)}">${esc(displayName(p.name))}</button>`;
const section = (title, chips, id = '') => `<div class="sect"><h3>${title}</h3><div class="chips"${id}>${chips}</div></div>`;
const eyebrow = (text, title, close) =>
  `<div class="top"><div><p class="eyebrow">${text}</p><h2>${title}</h2></div><button class="x" data-act="close" aria-label="${close}">${X}</button></div>`;
const heading = (title, colour, meta) =>
  `<div class="top"><div><h2>${title}</h2><p class="meta"><i style="--c:${colour}"></i>${meta}</p></div><button class="x" data-act="close" aria-label="Close">${X}</button></div>`;

function quizSetup(z) {
  const chip = (key, name, on) => `<button class="chip" data-pick="${esc(key)}" aria-pressed="${on}">${esc(name)}</button>`;
  const list = (items) => items.map((c) => chip(c.key, c.name, S.quizPick.has(c.key))).join('');
  return `${eyebrow('Name that structure', 'What should it cover?', 'End quiz')}
    <div class="tournav"><span class="eyebrow" style="margin:0">${z.count} structures</span><button class="go" data-act="quiz" ${z.count < 2 ? 'disabled' : ''}>Start</button></div>
    ${section('Anything', chip('showing', 'Everything showing', !S.quizPick.size))}
    ${section('Layers', list(z.choices.layers))}
    ${section('Groups', list(z.choices.groups))}`;
}
function quizCard(z) {
  if (z.setup) return quizSetup(z);
  if (z.done) {
    const verdict = z.right === z.total ? 'Every one. Try it with another layer showing.'
      : z.right >= z.total * 0.7 ? 'A strong score. The ones you missed are below.' : 'Worth another go. The ones you missed are below.';
    return `${eyebrow('Name that structure', `${z.right} of ${z.total}`, 'End quiz')}
      <p class="note">${verdict}</p>
      ${z.missed.length ? section('Look again', z.missed.map(partChip).join('')) : ''}
      <div class="tournav"><button data-act="close">Done</button><button data-act="quizsetup">Change</button><button class="go" data-act="quiz">Play again</button></div>`;
  }
  const p = S.sel.part, answered = z.answer != null;
  const options = z.options.map((o, i) => {
    const state = !answered ? '' : o === p ? 'right' : i === z.answer ? 'wrong' : 'dim';
    return `<button class="opt ${state}" data-opt="${i}" ${answered ? 'disabled' : ''}>${esc(displayName(o.name))}</button>`;
  }).join('');
  const below = !answered ? '<p class="hint">It is lit in colour; everything else is glass. Turn the body to look closer.</p>'
    : `<p class="note">${esc(p.info.note)}</p>
      <div class="tournav"><span class="eyebrow" style="margin:0">${SYS[p.sys].name} · ${p.region}</span><button class="go" data-act="qnext">${z.i + 1 === z.total ? 'See score' : 'Next'}</button></div>`;
  return `${eyebrow(`Question ${z.i + 1} of ${z.total} · ${z.right} right`, answered ? esc(displayName(p.name)) : 'What is this?', 'End quiz')}
    <div class="opts">${options}</div>${below}`;
}

function tourCard({tour: t, list}) {
  const stop = t.stops[t.i], names = uniqueNames(list);
  return `${eyebrow(`${esc(t.name)} · ${t.i + 1} of ${t.stops.length}`, esc(stop.title), 'End tour')}
    <p class="note">${esc(stop.text)}</p>
    ${names.length > 1 || displayName(list[0].name) !== stop.title ? section('On screen', names.slice(0, 8).map(partChip).join('')) : ''}
    <div class="tournav"><button data-act="prev" ${t.i ? '' : 'disabled'}>Back</button><div class="dots">${t.stops.map((_, i) => `<i class="${i === t.i ? 'on' : ''}"></i>`).join('')}</div><button class="go" data-act="next">${t.i === t.stops.length - 1 ? 'Finish' : 'Next'}</button></div>`;
}

const CHIPS = 12;
function cutControl(cut) {
  return `<div class="cut"><button class="chip strong" data-act="cut" aria-pressed="${!!cut}">${cut ? 'Close it up' : 'Cut it open'}</button>${cut ? `<input type="range" name="depth" min="0.05" max="0.95" step="0.01" value="${cut.at}" aria-label="Depth of the cut">` : ''}</div>`;
}
function groupCard({title, group, list, showAll}) {
  const sys = SYS[list[0].sys], names = uniqueNames(list);
  const chips = (showAll ? names : names.slice(0, CHIPS)).map(partChip).join('')
    + (names.length > CHIPS && !showAll ? `<button class="chip" data-act="more">Show ${names.length - CHIPS} more</button>` : '');
  return `${heading(esc(title), sys.colour, `${esc(sys.name)} · ${list.length} ${list.length === 1 ? 'part' : 'parts'}`)}
    <p class="note">${esc(group.note)}</p>
    ${group.cut == null ? '' : cutControl(S.sel.cut)}
    ${names.length < 2 ? '' : section('Its parts', chips)}`;
}

// The description gives the real length; the straight-line extent of these curved or coiled parts would contradict it.
const LENGTH_IN_NOTE = /^(duodenum|rectum|urethra|female urethra|fallopian tube|small intestine|large intestine|aorta root|abdominal aorta)$/i;
// An unpaired part is on the midline only if it lies about it: the liver, spleen, caecum and many others do not.
function placing({min: [lo], max: [hi], centroid: [x]}) {
  const way = x > 0 ? 'left' : 'right';
  if (Math.abs(x) > 0.01 && (x > 0 ? lo > -0.004 : hi < 0.004)) return [`${titleCase(way)} side`];
  if (Math.abs(x) < 0.02 && Math.abs(lo + hi) < 0.02) return ['Midline'];
  return Math.abs(x) > 0.025 && Math.abs(lo + hi) >= 0.02 ? [`Mostly on the ${way}`] : [];
}
function partCard({title, part: p}) {
  const sys = SYS[p.sys], groups = groupsOf(p), name = plain(p.name);
  // The heart chambers carry their side in the name.
  const side = p.side ? [`${titleCase(p.side)} side`] : /^(left|right) /i.test(p.name) ? [] : placing(p);
  const length = LENGTH_IN_NOTE.test(name) ? [] : [fmtLen(p.size)];
  const meta = (p.sys === 'skin' ? [sys.name] : [sys.name, p.region, ...side, ...length]).map((t) => `<span class="nw${t === length[0] ? ' length' : ''}">${esc(t)}</span>`).join('&nbsp;· ');
  return `${heading(esc(title), sys.colour, meta)}
    <p class="note">${esc(p.info.note)}</p>
    ${p.info.feel ? `<div class="feel"><h3>Find it on yourself</h3><p>${esc(p.info.feel)}</p></div>` : ''}
    ${groups.length ? section('Part of', groups.slice(0, 3).map((g) => `<button class="chip strong" data-group="${esc(g.name)}">${esc(g.name)}</button>`).join('')) : ''}
    ${p.sys === 'skin' ? '' : section('Next to it', nearChips(p), ' id="near"')}
    <div class="sect ask" id="ask" ${S.sample ? '' : 'hidden'}><h3>Ask Claude about it</h3><form><input name="q" placeholder="Ask anything about the ${esc(name.toLowerCase())}" aria-label="Question">${SEND}</form>
      <div class="chips">${QUESTIONS.map((q) => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`;
}

const SHOWN = 8;
function answerCard({question, list, text, done, failed, retry}) {
  return `${eyebrow('You asked', esc(titleCase(question)), 'Close')}
    <p class="note answer${!text || failed ? ' wait' : ''}" aria-live="polite" aria-busy="${!done}">${esc(text || 'Thinking…')}</p>
    ${list.length ? section('On screen', uniqueNames(list).slice(0, SHOWN).map(partChip).join('')) : ''}
    <div class="sect ask"${done && (!failed || retry) ? '' : ' hidden'}><form><input name="q" placeholder="Ask a follow-up" aria-label="Follow-up question">${SEND}</form></div>`;
}
// Updated in place as the words stream in, so the card doesn't jump.
export function renderAnswer() {
  const {text, done, failed, retry} = S.sel, el = $('#card .answer');
  el.textContent = text || 'Thinking…';
  el.classList.toggle('wait', !text || !!failed);
  el.setAttribute('aria-busy', !done);
  $('#card .ask').hidden = !done || (!!failed && !retry);
  if (failed && retry) $('#card .ask input').value = S.sel.question;
}

export function renderCard() {
  const s = S.sel, card = $('#card');
  const takeFocus = cardFocus.next || card.contains(document.activeElement);
  cardFocus.next = false;
  card.innerHTML = '<div class="grab"></div>' + (s.kind === 'quiz' ? quizCard(S.quiz) : s.tour ? tourCard(s) : s.kind === 'answer' ? answerCard(s) : s.kind === 'group' ? groupCard(s) : partCard(s));
  card.hidden = false; card.scrollTop = 0;
  if (takeFocus) { const t = card.querySelector('h2'); t.tabIndex = -1; t.focus({preventScroll: true}); }
  if (mode() !== 'wide') $('#rail').hidden = true;
}

// Neighbours by the gap between bounds, then the distance between centres.
function nearest(p, n = 6) {
  const gap = (q) => Math.sqrt([0, 1, 2].reduce((s, k) => s + Math.max(0, q.min[k] - p.max[k], p.min[k] - q.max[k]) ** 2, 0));
  const apart = (q) => Math.hypot(...[0, 1, 2].map((k) => q.centroid[k] - p.centroid[k]));
  const score = (q) => gap(q) + 0.35 * apart(q) + (q.sys === p.sys ? 0 : 0.03) + (q.size < 0.012 ? 0.02 : 0);
  const others = S.parts.filter((q) => q !== p && q.sys !== 'skin' && q.mesh && shown(q) && (!p.side || !q.side || q.side === p.side))
    .map((q) => [score(q), q]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
  return uniqueNames([p, ...others]).slice(1, n + 1);
}
// Updated in place, so a question or answer on the card survives layer and set changes.
const nearChips = (p) => nearest(p).map(partChip).join('');
// After the figure changes: the length, and what is next to it.
export function refreshLength() { const el = $('#card .length'); if (el && S.sel?.part) el.textContent = fmtLen(S.sel.part.size); }
export function refreshNear() { if (S.sel?.kind === 'part' && $('#near')) $('#near').innerHTML = nearChips(S.sel.part); }
