// Questions to Claude. It answers in words and shows what it means on the body.
import {S} from './state.js';
import {$, SYS} from './util.js';
import {DIRS} from './stage.js';
import {findNames, resolveNames} from './lookup.js';
import {showAnswer, showParts} from './selection.js';
import {renderAnswer} from './card.js';

const MEMORY = 6;  // turns of a conversation that go back to Claude

function context(about, canShow) {
  const layers = [...S.visible].filter((k) => k !== 'skin').map((k) => SYS[k].name).join(', ');
  return `You are a warm, exact anatomy tutor inside a 3D body atlas. The learner sees the ${S.sex} body with these layers on: ${layers}.
${about.length ? `They have selected: ${about.slice(0, 8).map((p) => p.name).join(', ')}.` : 'Nothing is selected.'}

${!canShow ? '' : `Point at what you talk about. Use find_structures to get exact names, then show once with the few structures that answer the question, before you write the answer. Skip showing only when the answer involves no particular structure. Where a question is about a symptom or a condition, show the structures involved.
`}
Answer in at most 110 words of plain prose for a curious adult, with no headings, lists, markdown or talk of tools. Use everyday words and define any medical term you use. If the question is about the learner's own symptoms, give general information and suggest seeing a clinician.`;
}

function toolsFor(ctl) {
  return [
    {name: 'find_structures', description: 'Search the atlas for structures and groups by anatomical or everyday name. Try one short name per call.',
      inputSchema: {type: 'object', properties: {query: {type: 'string'}}, required: ['query']},
      execute: ({query}) => findNames(String(query ?? ''))},
    {name: 'show', description: 'Light up structures in colour, fade the rest to glass and turn the body to them. Replaces what is lit.',
      inputSchema: {type: 'object', properties: {
        names: {type: 'array', items: {type: 'string'}, description: 'Exact names from find_structures'},
        side: {type: 'string', enum: ['left', 'right'], description: 'Only this side of paired structures'},
        view: {type: 'string', enum: ['front', 'side', 'back']},
      }, required: ['names']},
      execute: ({names, side, view}) => {
        if (ctl !== S.asking || ctl.signal.aborted) return {error: 'The learner has moved on.'};
        const {parts, unknown, sex} = resolveNames(Array.isArray(names) ? names : [names], side === 'left' || side === 'right' ? side : null);
        if (parts.length) showParts(parts, sex, DIRS[view]);
        return {shown: parts.length, unknown};
      }},
  ];
}

// With history, a follow-up in the same conversation.
export async function ask(question, history = []) {
  if (!S.sample) return;
  const about = S.sel?.part && S.sel.kind === 'part' ? [S.sel.part] : S.sel?.list ?? [];
  showAnswer(question, history, about);
  const ctl = S.asking = new AbortController(), state = S.sel;
  const update = (changes) => { if (ctl !== S.asking || S.sel?.kind !== 'answer') return; Object.assign(state, changes); renderAnswer(); };
  // Not every viewer lets a page offer tools; there Claude answers in words alone.
  const limits = await Promise.resolve().then(() => S.sample.limits?.()).catch(() => null);
  if (ctl !== S.asking) return;
  const canShow = !limits || !!limits.tools;
  const talk = [...history.slice(-MEMORY).flatMap((h) => [{role: 'user', content: h.q}, {role: 'assistant', content: h.a}]), {role: 'user', content: question}];
  // The instructions ride on the first turn.
  const turns = (withTools) => [{role: 'user', content: `${context(about, withTools)}\n\nQuestion: ${talk[0].content}`}, ...talk.slice(1)];
  const options = {signal: ctl.signal, modelTier: 'default', cache: false, onText: ({text}) => update({text})};
  try {
    let r;
    if (canShow) {
      try { r = await S.sample(turns(true), {...options, tools: toolsFor(ctl)}); }
      catch (err) { if (err?.code !== 'tools_unavailable') throw err; }
    }
    if (!r) r = await S.sample(turns(false), options);
    update({text: r.text, done: true});
  } catch (err) {
    if (err?.code === 'cancelled') return;
    update({done: true, failed: true, retry: err?.code !== 'not_granted', text: err?.code === 'not_granted' ? window.__demoCopy?.line || 'Asking Claude is turned off for this page.'
      : err?.code === 'rate_limited' ? 'Too many questions at once. Try again in a minute.' : 'Claude could not answer just now.'});
  }
}

export const historyOf = (s) => (s?.kind === 'answer' && s.done && !s.failed ? [...s.history, {q: s.question, a: s.text}] : s?.history ?? []);
