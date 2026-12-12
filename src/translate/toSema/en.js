// English -> SEMA meaning tree. Heuristic and literal: it aims to cover command-style
// sentences like the spec examples, and reports words it could not map.

import { enLookup, EN_PHRASES, isVerbish } from './lookup.js';
import { tokenize, splitSentences, splitCoordination, classOf, emptyClause, finalizeClause } from './shared.js';

const CONTRACTIONS = [
  [/\bdon't\b/gi, 'do not'], [/\bdoesn't\b/gi, 'does not'], [/\bdidn't\b/gi, 'did not'], [/\bcan't\b/gi, 'can not'],
  [/\bcannot\b/gi, 'can not'], [/\bwon't\b/gi, 'will not'], [/\bisn't\b/gi, 'is not'], [/\baren't\b/gi, 'are not'],
  [/\bwasn't\b/gi, 'was not'], [/\bweren't\b/gi, 'were not'], [/\bhaven't\b/gi, 'have not'], [/\bhasn't\b/gi, 'has not'],
  [/\bshouldn't\b/gi, 'should not'], [/\bmustn't\b/gi, 'must not'], [/\bI'm\b/g, 'I am'], [/\bit's\b/gi, 'it is'],
  [/\byou're\b/gi, 'you are'], [/\bI've\b/g, 'I have'], [/\byou've\b/gi, 'you have'], [/\bI'll\b/g, 'I will'],
];

const DET = { the: 'def', a: 'indef', an: 'indef', this: 'def', these: 'def', those: 'def', some: 'indef', which: 'wh', what: 'wh' };
const ALL = new Set(['all', 'every', 'each']);
const POSSESSIVE = { my: 'min', our: 'min', your: 'tun', its: 'dit', his: 'dit', her: 'dit', their: 'dit' };
const PRONOUN = { i: 'min', me: 'min', we: 'min', us: 'min', you: 'tun', it: 'dit', he: 'dit', she: 'dit', him: 'dit', they: 'dit', them: 'dit' };
const PREP = {
  to: 'ga', into: 'ga', onto: 'ga', toward: 'ga', towards: 'ga', for: 'ga',
  from: 'fo', off: 'fo', because: 'fo', out: 'fo',
  in: 'ni', at: 'ni', on: 'ni', inside: 'ni', during: 'ni', within: 'ni',
  with: 'vi', using: 'vi', via: 'vi', by: 'vi',
  of: 'di',
};
const TIME_ROOTS = new Set(['minut', 'hor', 'dag', 'temp']);
const SPECIAL_NP = {
  yesterday: { case: 'ni', parts: ['pas', 'dag'] },
  tomorrow: { case: 'ni', parts: ['post', 'dag'] },
  today: { case: 'ni', parts: ['dag'], det: 'def' },
};
const IGNORE = new Set(['please', 'now', 'right', 'currently', 'then', 'just', 'kindly', 'also', 'environment', 'so', 'true', 'there']);
const AUX = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'will', 'shall', 'would',
  'can', 'could', 'may', 'might', 'must', 'should', 'have', 'has', 'had', 'need', 'not', 'never', 'already', 'going', 'able']);
const REL = new Set(['that', 'which', 'who', 'whom']);
const ADVERB_ONLY = new Set(['well', 'badly', 'quickly', 'fast']);

function wordInfo(tok) {
  if (tok.t !== 'word') return null;
  return enLookup(tok.v);
}

/** Does this token list contain a verb? (used to tell clause from noun coordination) */
function hasVerb(tokens) {
  return tokens.some((t, k) => {
    if (t.t !== 'word') return false;
    if (['is', 'are', 'was', 'were', 'am'].includes(t.v)) return true;
    const info = wordInfo(t);
    if (!info?.root) return false;
    const prev = tokens[k - 1];
    if (prev && prev.t === 'word' && (DET[prev.v] || POSSESSIVE[prev.v] || ALL.has(prev.v))) return false;
    return info.pos === 'v' || (info.pos === 'any' && isVerbish(info.root)) || info.past || info.ing;
  });
}

/** Merge multi-word lexicon phrases ("turn on") into single tokens. */
function joinPhrases(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    let matched = false;
    for (const ph of EN_PHRASES) {
      const words = ph.split(' ');
      if (words.every((w, k) => tokens[i + k]?.t === 'word' && (tokens[i + k].v === w || (k === 0 && enLookup(tokens[i].v)?.root && enLookup(tokens[i].v)?.root === enLookup(w)?.root && tokens[i].v.startsWith(w.slice(0, 3)))))) {
        out.push({ t: 'word', v: ph, raw: words.join(' '), phraseFrom: tokens[i].v });
        i += words.length - 1;
        matched = true;
        break;
      }
    }
    if (!matched) out.push(tokens[i]);
  }
  return out;
}

class ClauseAnalyzer {
  constructor(tokens, ctx) {
    this.toks = tokens.filter((t) => !(t.t === 'word' && IGNORE.has(t.v)) && t.t !== 'punct');
    this.ctx = ctx;
    this.c = emptyClause();
    this.unknown = ctx.unknown;
    this.notes = ctx.notes;
  }

  /** Parse a noun phrase starting at index i. Returns { np, next } or null. */
  np(i, kase) {
    const toks = this.toks;
    const np = { case: kase, det: null, qty: null, cls: null, value: null, of: null, which: null };
    let j = i;
    let name = false;
    let pluralHint = false;
    const parts = [];
    const coord = [];

    const special = toks[j]?.t === 'word' && SPECIAL_NP[toks[j].v];
    if (special) {
      return { np: { ...np, case: kase === 'te' ? special.case : kase, det: special.det ?? null, cls: 'state', value: { parts: special.parts.map((r) => ({ kind: 'root', value: r })) } }, next: j + 1 };
    }
    for (;;) {
      const t = toks[j];
      if (!t || t.t !== 'word') break;
      if (DET[t.v] && !parts.length) { np.det = DET[t.v]; if (t.v === 'some' || t.v === 'these' || t.v === 'those') pluralHint = true; j++; continue; }
      if (ALL.has(t.v) && !parts.length) { np.qty = 'all'; j++; continue; }
      if (POSSESSIVE[t.v] && !parts.length) { np.of = this.pronounNP(POSSESSIVE[t.v], 'di'); np.det = 'def'; j++; continue; }
      break;
    }
    if (np.det === 'wh' && toks[j]?.t === 'word' && (AUX.has(toks[j].v) || !wordInfo(toks[j]))) {
      // bare "what" / "which": wh entity
      return { np: { ...np, cls: 'thing', value: { parts: [{ kind: 'root', value: 'zen' }] } }, next: j };
    }
    // After a head-final token (literal, name, pronoun, value): continue only for "and/or <noun>".
    const coordAhead = () => {
      const c = toks[j];
      const next = toks[j + 1];
      if (!(c?.t === 'word' && (c.v === 'and' || c.v === 'or') && parts.length && next)) return false;
      return next.t !== 'word' || DET[next.v] || ALL.has(next.v) || next.cap || !hasVerb([next]);
    };
    const takeCoord = () => {
      coord.push({ parts: parts.splice(0), op: toks[j].v });
      j++;
      while (toks[j]?.t === 'word' && (DET[toks[j].v] || ALL.has(toks[j].v))) j++;
    };
    for (;;) {
      const t = toks[j];
      if (!t) break;
      if (t.t === 'num') {
        const count = parts.length === 0 && toks[j + 1]?.t === 'word' && wordInfo(toks[j + 1]);
        if (t.time && !parts.length) parts.push({ kind: 'root', value: 'hor' });
        if (count && t.v.includes('.')) this.notes.push(`"${t.raw}" cannot be a count (decimals are not allowed before a noun).`);
        parts.push({ kind: 'num', value: t.v });
        j++;
        if (!count) { if (coordAhead()) { takeCoord(); continue; } break; }
        continue;
      }
      if (t.t === 'lit') { parts.push({ kind: 'lit', value: t.v }); j++; if (coordAhead()) { takeCoord(); continue; } break; }
      if (t.t !== 'word') break;
      if ((PREP[t.v] && t.v !== 'of') || (t.v === 'of' && !parts.length) || REL.has(t.v) || AUX.has(t.v) || DET[t.v] || POSSESSIVE[t.v]) break;
      if (SPECIAL_NP[t.v] && parts.length) break;
      if (t.v === 'of' && parts.length) {
        // "the code of the machine": possessor
        const r = this.np(j + 1, 'di');
        if (r?.np) { np.of = r.np; j = r.next; }
        break;
      }
      if (t.v === 'and' || t.v === 'or') {
        // noun coordination: "the server and the machine"
        if (coordAhead()) { takeCoord(); continue; }
        break;
      }
      if (PRONOUN[t.v] && !parts.length) { parts.push({ kind: 'root', value: PRONOUN[t.v] }); j++; if (coordAhead()) { takeCoord(); continue; } break; }
      const info = wordInfo(t);
      if (info?.compound) { parts.push(...info.compound.map((r) => ({ kind: 'root', value: r }))); j++; continue; }
      if (info?.root) {
        if (parts.length && info.ly) break; // adverb after the noun
        if (parts.length && ADVERB_ONLY.has(t.v)) break;
        if (info.pos === 'v' && parts.length && isVerbish(info.root)) break; // next verb ("the dog sleeps": 3sg -s, not a plural noun)
        parts.push({ kind: 'root', value: info.root });
        if (info.plural) pluralHint = true;
        j++;
        continue;
      }
      if (t.cap && (t !== this.toks[0] || parts.length === 0)) {
        parts.push({ kind: 'lit', value: t.raw });
        name = true;
        j++;
        if (coordAhead()) { takeCoord(); continue; }
        break;
      }
      this.unknown.push(t.raw);
      j++;
    }
    if (!parts.length && !coord.length) return np.of ? { np: null, next: j, orphanOf: np.of } : null;
    if (coord.length) {
      const items = [...coord.map((c) => ({ parts: c.parts })), ...(parts.length ? [{ parts }] : [])].filter((x) => x.parts.length);
      np.value = items.length === 1 ? items[0] : { logic: coord[0].op === 'or' ? 'or' : 'and', items };
      np.cls = classOf(items[items.length - 1].parts, { name });
    } else {
      np.value = { parts };
      np.cls = classOf(parts, { name });
      const head = parts[parts.length - 1];
      if (pluralHint && !np.qty && !(parts.length > 1 && parts[parts.length - 2].kind === 'num') && head.kind === 'root') np.qty = 'plural';
    }
    if (np.det === 'wh' && np.value.parts?.[0]?.value === 'zen') np.cls = 'thing';
    return { np, next: j };
  }

  pronounNP(root, kase) {
    return { case: kase, det: null, qty: null, cls: classOf([{ kind: 'root', value: root }]), value: { parts: [{ kind: 'root', value: root }] }, of: null, which: null };
  }

  addArg(np) {
    if (np.case === 'di') { this.pendingOf = np; return; }
    if (this.pendingOf) { np.of = this.pendingOf; this.pendingOf = null; }
    this.c.args.push(np);
    this.lastNP = np;
  }

  run() {
    const { c, toks } = this;
    const p = c.pred;
    let i = 0;
    let subject = null;
    let beAux = false;
    let haveAux = false;
    let doAux = false;

    // Leading wh-word: "Who wrote the code?"
    if (toks[0]?.t === 'word' && (toks[0].v === 'who' || toks[0].v === 'what') && this.ctx.question) {
      const isAuxNext = toks[1]?.t === 'word' && ['did', 'do', 'does', 'is', 'are', 'was', 'will', 'can'].includes(toks[1].v);
      const wh = { case: 'su', det: 'wh', qty: null, cls: toks[0].v === 'who' ? 'person' : 'thing', value: { parts: [{ kind: 'root', value: 'zen' }] }, of: null, which: null };
      if (isAuxNext && toks[0].v === 'what') { wh.case = 'te'; this.whObject = wh; } else subject = wh;
      i = 1;
    }

    // Question inversion: "Is the connection working?" / "Did you test it?"
    if (this.ctx.question && toks[i]?.t === 'word' && AUX.has(toks[i].v)) {
      this.aux(toks[i].v, { setBe: () => (beAux = true), setHave: () => (haveAux = true), setDo: () => (doAux = true) });
      i++;
    }

    // Subject + auxiliaries before the verb
    while (i < toks.length && !p.value) {
      const t = toks[i];
      if (t.t === 'word' && AUX.has(t.v)) {
        if (t.v === 'have' && toks[i + 1]?.v === 'to') { p.mood = 'must'; i += 2; continue; }
        if (t.v === 'going' && toks[i + 1]?.v === 'to') { p.tense = 'future'; i += 2; continue; }
        if (t.v === 'able' && toks[i + 1]?.v === 'to') { p.mood = 'can'; i += 2; continue; }
        if (t.v === 'need' && toks[i + 1]?.v === 'to') { p.mood = 'must'; i += 2; continue; }
        this.aux(t.v, { setBe: () => (beAux = true), setHave: () => (haveAux = true), setDo: () => (doAux = true) });
        i++;
        continue;
      }
      if (t.t === 'word' && t.v === 'to') { i++; continue; }
      const info = wordInfo(t);
      const verbLike = info?.root && !info.compound && (info.pos === 'v' || info.past || info.ing || (info.pos === 'any' && isVerbish(info.root)));
      if (verbLike && (subject || i === 0 || beAux || haveAux || doAux || p.mood || p.tense !== 'present' || !this.looksLikeNounStart(i))) {
        if (!subject && this.mayBeSubjectNoun(i)) { /* fallthrough to subject parsing */ } else {
          p.value = { parts: [{ kind: 'root', value: info.root }] };
          if (info.past && !haveAux) p.tense = 'past';
          if (info.past && haveAux) { p.aspect = 'perfect'; p.tense = p.tense === 'future' ? 'future' : 'past'; }
          if (info.ing && beAux) p.aspect = 'progressive';
          i++;
          break;
        }
      }
      if (subject) {
        // an adjective after "is": "power is low"
        if (beAux) break;
        this.unknown.push(t.raw);
        i++;
        continue;
      }
      const r = this.np(i, 'su');
      if (!r) { if (t.t === 'word') this.unknown.push(t.raw); i++; continue; }
      if (r.np) subject = r.np;
      i = r.next;
    }
    if (!p.value && (beAux || haveAux)) {
      p.value = { parts: [{ kind: 'root', value: haveAux ? 'pren' : 'zen' }] };
      if (haveAux) this.notes.push('"have" read as possession (pren, "take/receive").');
    }

    // After the verb: particles, objects, prepositional phrases, manners, sub-clauses
    while (i < toks.length) {
      const t = toks[i];
      if (t.t === 'word' && (t.v === 'not' || t.v === 'never')) { this.negNext = true; i++; continue; }
      if (t.t === 'word' && t.v === 'already') { p.aspect = 'perfect'; i++; continue; }
      if (t.t === 'word' && REL.has(t.v)) {
        const rest = toks.slice(i + 1);
        const sub = analyzeClauseTokens(rest, { ...this.ctx, question: false, relative: !!this.lastNP });
        if (this.lastNP) {
          if (sub.kind === 'clause' && !sub.args.some((a) => a.case === 'te')) sub.args.push(this.pronounNP('dit', 'te'));
          this.lastNP.which = sub;
        } else p.that = sub;
        i = toks.length;
        break;
      }
      if (t.t === 'word' && PREP[t.v]) {
        let kase = PREP[t.v];
        i++;
        if (t.v === 'out' && toks[i]?.v === 'of') i++;
        if (t.v === 'because' && toks[i]?.v === 'of') i++;
        const r = this.np(i, kase);
        if (!r || !r.np) continue;
        if (t.v === 'for' && r.np.value.parts && TIME_ROOTS.has(r.np.value.parts[r.np.value.parts.length - 1].value)) r.np.case = 'ni';
        if (kase === 'ga' && r.np.value.parts?.length === 1 && r.np.value.parts[0].kind === 'num') r.np.cls = 'state';
        if (kase === 'di' && this.lastNP) {
          // "the code of the machine": possessor goes before the possessed NP
          r.np.case = 'di';
          this.lastNP.of = r.np;
        } else this.addArg(r.np);
        i = r.next;
        continue;
      }
      const info = wordInfo(t);
      const isManner = info?.root && (info.pos === 'adj' || info.ly || ADVERB_ONLY.has(t.v)) && (beAux || p.value?.parts[0].value === 'zen' || info.ly || ADVERB_ONLY.has(t.v) || this.lastNP);
      if (isManner && !(toks[i + 1] && wordInfo(toks[i + 1])?.pos === 'n' && !ADVERB_ONLY.has(t.v) && !info.ly)) {
        c.manners.push({ neg: !!this.negNext, value: { parts: [{ kind: 'root', value: info.root }] } });
        this.negNext = false;
        i++;
        continue;
      }
      const r = this.np(i, 'te');
      if (!r) { if (t.t === 'word' && !(t.v in DET)) this.unknown.push(t.raw); i++; continue; }
      if (r.np) {
        if (r.np.case === 'te' && this.c.args.some((a) => a.case === 'te')) r.np.case = 'ga';
        this.addArg(r.np);
      }
      i = r.next;
    }
    if (this.negNext) { p.neg = true; this.negNext = false; }
    if (this.whObject) c.args.unshift(this.whObject);

    // Subject & mood resolution
    const imperativeShape = !subject && !this.ctx.question && !this.ctx.relative && !this.ctx.complement;
    if (imperativeShape && !p.mood && p.tense === 'present' && !beAux) p.mood = 'must';
    if (subject) {
      const h = subject.value.parts?.[subject.value.parts.length - 1];
      const deictic = subject.value.parts?.length === 1 && h.kind === 'root' ? h.value : null;
      if (deictic === 'min' && p.mood !== 'must' && !subject.of) subject = null; // implicit speaker
      else if (deictic === 'tun' && p.mood === 'must' && !subject.of) subject = null; // implicit addressee
    }
    c.subject = subject ?? { implicit: 'speaker' };
    if (this.pendingOf) { this.notes.push('Possessor without a following noun was dropped.'); }
    return finalizeClause(c, this.notes);
  }

  looksLikeNounStart(i) {
    const prev = this.toks[i - 1];
    return !!prev && prev.t === 'word' && (DET[prev.v] || POSSESSIVE[prev.v] || ALL.has(prev.v));
  }

  /** "the machine created …": a noun-ish word at the start followed by a verb is a subject. */
  mayBeSubjectNoun(i) {
    const t = this.toks[i];
    const info = wordInfo(t);
    if (!info) return false;
    const next = this.toks[i + 1];
    if (next?.t === 'word' && !info.past && !info.ing && (['is', 'are', 'was', 'were', 'will', 'can', 'must', 'has', 'had'].includes(next.v) || wordInfo(next)?.past)) return true;
    if (info.pos !== 'n' && !(info.pos === 'any' && !isVerbish(info.root))) return false;
    return this.toks.slice(i + 1).some((x) => x.t === 'word' && (AUX.has(x.v) || wordInfo(x)?.past || wordInfo(x)?.pos === 'v'));
  }

  aux(w, { setBe, setHave, setDo }) {
    const p = this.c.pred;
    switch (w) {
      case 'not': case 'never': p.neg = true; break;
      case 'already': p.aspect = 'perfect'; break;
      case 'will': case 'shall': p.tense = 'future'; break;
      case 'would': p.tense = 'future'; break;
      case 'can': case 'may': case 'might': p.mood = 'can'; break;
      case 'could': p.mood = 'can'; p.tense = 'past'; break;
      case 'must': case 'should': p.mood = 'must'; break;
      case 'did': p.tense = 'past'; setDo(); break;
      case 'do': case 'does': setDo(); break;
      case 'was': case 'were': p.tense = 'past'; setBe(); break;
      case 'am': case 'is': case 'are': case 'be': case 'been': case 'being': setBe(); break;
      case 'have': case 'has': setHave(); break;
      case 'had': p.tense = 'past'; setHave(); break;
      default: break;
    }
  }
}

function analyzeClauseTokens(tokens, ctx) {
  // Conditional: "if X, (then) Y"
  if (tokens[0]?.t === 'word' && tokens[0].v === 'if') {
    let k = tokens.findIndex((t, n) => n > 0 && ((t.t === 'punct' && t.v === ',') || (t.t === 'word' && t.v === 'then')));
    if (k === -1) k = tokens.length;
    const cond = tokens.slice(1, k);
    const then = tokens.slice(k + 1).filter((t) => !(t.t === 'word' && t.v === 'then'));
    return {
      kind: 'if',
      condition: analyzeClauseTokens(cond, { ...ctx, complement: true }),
      then: then.length ? analyzeClauseTokens(then, ctx) : (ctx.notes.push('Conditional without a consequence.'), analyzeClauseTokens(cond, ctx)),
    };
  }
  return splitCoordination(tokens, {
    andWords: new Set(['and']),
    orWords: new Set(['or']),
    hasVerb,
    makeClause: (toks) => new ClauseAnalyzer(toks, ctx).run(),
  });
}

/**
 * @param {string} text English input
 * @returns {{ meanings: Array<{question, body}>, unknown: string[], notes: string[] }}
 */
export function englishToMeaning(text) {
  let t = text;
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  const unknown = [];
  const notes = [];
  const meanings = splitSentences(joinPhrases(tokenize(t))).map(({ tokens, end }) => {
    const question = end === '?';
    const first = tokens[0]?.t === 'word' ? tokens[0].v : '';
    const wh = question && ['who', 'what', 'which'].includes(first);
    const body = analyzeClauseTokens(tokens, { question, unknown, notes });
    return { question: question ? (wh ? 'wh' : 'yes_no') : null, body };
  });
  return { meanings, unknown, notes };
}

