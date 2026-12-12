// Hungarian -> SEMA meaning tree. Hungarian marks roles with suffixes, which maps
// nicely onto SEMA case blocks. The morphology here is a small suffix-stripper, not a
// full analyzer: it covers the command-style sentences of the spec and reports the rest.

import { HU_STEMS, isVerbish } from './lookup.js';
import { HU_PARTICLE_VERBS } from '../../data/lexicon.js';
import { tokenize, splitSentences, splitCoordination, classOf, emptyClause, finalizeClause } from './shared.js';

const DET = { a: 'def', az: 'def', egy: 'indef', melyik: 'wh', ezt: 'def', ez: 'def', azt: null };
const ALL = new Set(['minden', 'összes', 'valamennyi', 'mindegyik']);
const NEG = new Set(['nem', 'ne', 'sem', 'tilos']);
const MUST = { kell: 'present', kellett: 'past', kellene: 'present', muszáj: 'present', tilos: 'present' };
const FUT = new Set(['fog', 'fogja', 'fogom', 'fogod', 'fogok', 'fogsz', 'fogunk', 'fogtok', 'fognak', 'fogják']);
const CAN = new Set(['lehet', 'képes', 'tud', 'tudok', 'tudsz', 'tudunk', 'tudtok', 'tudnak', 'tudja', 'tudom', 'tudod', 'tudják', 'tudott', 'tudtam']);
const COPULA = { van: 'present', vannak: 'present', vagyok: 'present', vagy: null, volt: 'past', voltak: 'past', lesz: 'future', lesznek: 'future' };
const TIME_ROOTS = new Set(['minut', 'hor', 'dag', 'temp']);
const PARTICLES = new Set(['el', 'meg', 'be', 'le', 'fel', 'vissza', 'át', 'oda', 'ide', 'össze', 'szét', 'ki']);
const IGNORE = new Set(['kérlek', 'kérem', 'légyszi', 'légy', 'szíves', 'is', 'csak', 'azonnal', 'akkor', 'pedig', 'éppen', 'épp', 'már', 'e']);
const VERB_PREFIXES = ['vissza', 'össze', 'szét', 'meg', 'fel', 'el', 'be', 'ki', 'le', 'át'];
const REL = { ami: 'su', amely: 'su', aki: 'su', amelyik: 'su', amit: 'te', amelyet: 'te', akit: 'te', amelyiket: 'te' };
const SPECIAL_NP = {
  tegnap: { parts: ['pas', 'dag'] },
  holnap: { parts: ['post', 'dag'] },
  ma: { parts: ['dag'], det: 'def' },
};

const PRONOUN_FORMS = {};
const P = {
  min: { su: ['én'], te: ['engem'], ga: ['nekem', 'rám', 'hozzám', 'belém'], fo: ['tőlem', 'belőlem', 'rólam'], ni: ['nálam', 'bennem', 'rajtam'], vi: ['velem'] },
  tun: { su: ['te', 'ön'], te: ['téged', 'önt'], ga: ['neked', 'rád', 'hozzád', 'beléd', 'önnek'], fo: ['tőled', 'belőled', 'rólad'], ni: ['nálad', 'benned', 'rajtad'], vi: ['veled', 'önnel'] },
  dit: { su: ['ő', 'az', 'ez', 'ők'], te: ['őt', 'azt', 'ezt', 'őket'], ga: ['neki', 'annak', 'arra', 'abba', 'hozzá'], fo: ['tőle', 'attól', 'abból', 'arról'], ni: ['nála', 'abban', 'ott', 'azon'], vi: ['vele', 'azzal', 'ezzel'] },
};
for (const [root, cases] of Object.entries(P)) for (const [c, forms] of Object.entries(cases)) for (const f of forms) PRONOUN_FORMS[f] = { root, case: c };
const WH = {
  ki: { cls: 'person', case: 'su' }, kit: { cls: 'person', case: 'te' }, kinek: { cls: 'person', case: 'ga' }, kitől: { cls: 'person', case: 'fo' }, kivel: { cls: 'person', case: 'vi' },
  mi: { cls: 'thing', case: 'su' }, mit: { cls: 'thing', case: 'te' }, minek: { cls: 'thing', case: 'ga' }, miből: { cls: 'thing', case: 'fo' }, mivel: { cls: 'thing', case: 'vi' },
};

// ── suffix grammar ───────────────────────────────────────────────────────────
const CASE_SUFFIX = [
  [/^(?:[oeöa]?t)$/, 'te'],
  [/^(?:ba|be|ra|re|nak|nek|hoz|hez|höz|ig)$/, 'ga'],
  [/^(?:ból|ből|ról|ről|tól|től)$/, 'fo'],
  [/^(?:ban|ben|on|en|ön|n|nál|nél|kor)$/, 'ni'],
  [/^(?:val|vel)$/, 'vi'],
];
const PLURALS = ['', 'k', 'ok', 'ek', 'ök', 'ak'];
const POSSESSIVES = [['', null], ['m', 'min'], ['om', 'min'], ['em', 'min'], ['öm', 'min'], ['am', 'min'],
  ['d', 'tun'], ['od', 'tun'], ['ed', 'tun'], ['öd', 'tun'], ['ad', 'tun'], ['a', 'dit'], ['e', 'dit'], ['ja', 'dit'], ['je', 'dit']];

/** Split a noun ending into plural + possessive + case, preferring the simplest reading. */
function nounRest(rest, stem) {
  // assimilated instrumental: gép+pel, kapcsolat+tal
  const ins = rest.match(/^(.)(al|el)$/);
  if (ins && stem.endsWith(ins[1])) return { case: 'vi', plural: false, poss: null };
  for (const pl of PLURALS) {
    if (!rest.startsWith(pl)) continue;
    for (const [px, poss] of POSSESSIVES) {
      if (!rest.startsWith(pl + px)) continue;
      const cs = rest.slice(pl.length + px.length);
      if (cs === '') return { case: 'su', plural: !!pl, poss };
      const hit = CASE_SUFFIX.find(([re]) => re.test(cs));
      if (hit) return { case: hit[1], plural: !!pl, poss };
    }
  }
  return null;
}

const VERB_FORMS = [
  [/^[ae]?ni$/, 'inf'],
  [/^(?:s|z|j)?(?:d|on|en|ön|ad|ed|uk|ük|unk|ünk|anak|enek|ál|él)$|^(?:s|z|j)$/, 'imp'],
  [/^(?:[oeö]?tt?)(?:am|em|ál|él|a|e|unk|ünk|atok|etek|ak|ek|uk|ük|ad|ed|ok|ék|ák)?$/, 'past'],
  [/^(?:ok|ek|ök|sz|unk|ünk|tok|tek|tök|nak|nek|om|em|öm|od|ed|öd|ja|i|juk|ik|ják|itek|itok)?$/, 'pres'],
];
function verbRest(rest) {
  const hit = VERB_FORMS.find(([re]) => re.test(rest));
  return hit ? hit[1] : null;
}

/** 2nd person singular endings ("tesztelted", "küldesz") reveal an explicit "you" subject. */
function verbPerson(rest, form) {
  if (form === 'past' && /(?:ad|ed|ál|él)$/.test(rest)) return 'tun';
  if (form === 'pres' && /^(?:sz|od|ed|öd)$/.test(rest)) return 'tun';
  return null;
}

/**
 * Analyze one Hungarian word.
 * @returns {null | {kind:'noun', root|compound, case, plural, poss} | {kind:'verb', root, form} | {kind:'adj', root, adverb}}
 */
export function analyzeWord(word) {
  const w = word.toLowerCase().replace(/-e$/, '');
  const tries = [w, ...VERB_PREFIXES.filter((p) => w.startsWith(p) && w.length > p.length + 2).map((p) => w.slice(p.length))];
  for (const form of tries) {
    for (const s of HU_STEMS) {
      if (!form.startsWith(s.stem)) continue;
      const rest = form.slice(s.stem.length);
      if (s.pos === 'v' && isVerbish(s.root)) {
        const vf = verbRest(rest);
        if (vf) return { kind: 'verb', root: s.root, form: vf, person: verbPerson(rest, vf) };
        // potential -hat/-het: "törölheti" = can delete
        const pot = rest.match(/^h[ae]t(.*)$/);
        if (pot && verbRest(pot[1])) return { kind: 'verb', root: s.root, form: verbRest(pot[1]), potential: true };
      }
      if (s.pos === 'adj') {
        if (rest === '' || /^(?:an|en|ul|ül|n)$/.test(rest)) return { kind: 'adj', root: s.root, adverb: rest !== '' };
      }
      const nr = nounRest(rest, s.stem);
      if (nr) return { kind: 'noun', root: s.root, compound: s.compound, ...nr };
    }
  }
  return null;
}

function unlengthen(w) {
  return w.replace(/á$/, 'a').replace(/é$/, 'e');
}

/** "Annának" -> { name: 'Anna', case: 'ga' } */
function analyzeName(raw) {
  for (const [re, kase] of CASE_SUFFIX) {
    for (let k = 1; k <= 4 && k < raw.length - 1; k++) {
      const suf = raw.slice(-k);
      if (re.test(suf)) return { name: unlengthen(raw.slice(0, -k)), case: kase };
    }
  }
  return { name: raw, case: 'su' };
}

function suffixCase(suffix) {
  if (!suffix) return 'su';
  const hit = CASE_SUFFIX.find(([re]) => re.test(suffix.replace(/^[aeoöá]?(?=[bnrtkv])/, '')) || re.test(suffix));
  return hit ? hit[1] : 'su';
}

const rootPart = (r) => ({ kind: 'root', value: r });
const dictNP = (kase, root) => ({ case: kase, det: null, qty: null, cls: classOf([rootPart(root)]), value: { parts: [rootPart(root)] }, of: null, which: null });

function hasVerb(tokens) {
  return tokens.some((t) => t.t === 'word' && (t.v in COPULA || t.v in MUST || FUT.has(t.v) || analyzeWord(t.v)?.kind === 'verb'));
}

class ClauseAnalyzer {
  constructor(tokens, ctx) {
    this.toks = tokens.filter((t) => t.t !== 'punct');
    this.ctx = ctx;
    this.c = emptyClause();
    this.pending = this.freshPending();
    this.nominatives = [];
    this.particles = new Set();
  }

  freshPending() { return { det: null, qty: null, mods: [], count: null, index: null, lit: null }; }

  /** Close the pending modifiers into an NP with the given head part and case. */
  closeNP(headParts, kase, { plural = false, poss = null, name = false } = {}) {
    const pd = this.pending;
    this.pending = this.freshPending();
    const parts = [...pd.mods.map(rootPart)];
    const headRoot = headParts[headParts.length - 1]?.value;
    // "22 órakor" is a clock time (hor 22), not a count of hours
    if (pd.count !== null && headRoot === 'hor' && kase === 'ni') { pd.index = pd.count; pd.count = null; }
    // "10 percre" is a duration: SEMA uses ni for time spans (spec example 11)
    if (kase === 'ga' && TIME_ROOTS.has(headRoot)) kase = 'ni';
    if (pd.count !== null) parts.push({ kind: 'num', value: pd.count });
    parts.push(...headParts);
    if (pd.index !== null) parts.push({ kind: 'num', value: pd.index });
    if (pd.lit !== null) parts.push({ kind: 'lit', value: pd.lit });
    const np = { case: kase, det: pd.qty === 'all' ? null : pd.det, qty: pd.qty, cls: classOf(parts, { name }), value: { parts }, of: null, which: null };
    if (plural && !np.qty && pd.count === null) np.qty = 'plural';
    if (poss) {
      np.of = poss === 'dit' && this.possessor ? this.possessor : dictNP('di', poss);
      this.possessor = null;
      np.det = np.det ?? 'def';
    }
    this.place(np);
    return np;
  }

  place(np) {
    if (np.case === 'su') { this.nominatives.push(np); this.lastNP = np; return; }
    if (np.case === 'te' && this.c.args.some((a) => a.case === 'te')) np.case = 'ga';
    this.c.args.push(np);
    this.lastNP = np;
  }

  run() {
    const { toks, c } = this;
    const p = c.pred;
    const hasInfinitive = toks.some((t) => t.t === 'word' && analyzeWord(t.v)?.form === 'inf');
    let copula = false;

    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.t === 'num') {
        if (t.suffix && /^[aeoö]s$/.test(t.suffix)) this.pending.index = t.v; // 3-as szoba
        else if (t.suffix) this.closeNP([{ kind: 'num', value: t.v }], suffixCase(t.suffix));
        else if (t.ordinal) this.pending.index = t.v;
        else if (toks[i + 1]?.t === 'word' && analyzeWord(toks[i + 1].v)?.kind === 'noun') this.pending.count = t.v;
        else this.closeNP([{ kind: 'num', value: t.v }], 'su');
        continue;
      }
      if (t.t === 'lit') {
        const next = toks[i + 1];
        const nextNoun = next?.t === 'word' && analyzeWord(next.v);
        if (!t.suffix && nextNoun?.kind === 'noun') { this.pending.lit = t.v; continue; }
        this.closeNP([{ kind: 'lit', value: t.v }], suffixCase(t.suffix), { name: false });
        continue;
      }
      const w = t.v;
      if (w === 'hogy') {
        p.that = analyzeTokens(toks.slice(i + 1), { ...this.ctx, complement: true });
        break;
      }
      if (REL[w] && this.lastNP) {
        const sub = analyzeTokens(toks.slice(i + 1), { ...this.ctx, complement: true });
        if (sub.kind === 'clause') {
          const has = REL[w] === 'te' ? sub.args.some((a) => a.case === 'te') : !sub.subject.implicit;
          if (!has) {
            if (REL[w] === 'te') sub.args.push(dictNP('te', 'dit'));
            else sub.subject = dictNP('su', 'dit');
          }
        }
        this.lastNP.which = sub;
        break;
      }
      if (SPECIAL_NP[w]) {
        const sp = SPECIAL_NP[w];
        this.c.args.push({ case: 'ni', det: sp.det ?? null, qty: null, cls: 'state', value: { parts: sp.parts.map(rootPart) }, of: null, which: null });
        continue;
      }
      if (w in DET && !(w === 'az' && this.isPronounAz(i))) { if (DET[w]) this.pending.det = DET[w]; continue; }
      if (ALL.has(w)) { this.pending.qty = 'all'; continue; }
      if (NEG.has(w)) { p.neg = true; if (w === 'tilos') p.mood = 'must'; continue; }
      if (w in MUST && w !== 'tilos') { p.mood = 'must'; if (MUST[w] === 'past') p.tense = 'past'; continue; }
      if (FUT.has(w) && hasInfinitive) { p.tense = 'future'; continue; }
      if (CAN.has(w) && hasInfinitive) { p.mood = 'can'; if (/tt/.test(w)) p.tense = 'past'; continue; }
      if (w === 'már') { p.aspect = 'perfect'; continue; }
      if (w === 'éppen' || w === 'épp' || w === 'most') { p.aspect = 'progressive'; continue; }
      if (w in COPULA && !(w === 'vagy' && i > 0)) { copula = true; if (COPULA[w] && COPULA[w] !== 'present') p.tense = COPULA[w]; continue; }
      if (WH[w] && !(w === 'ki' && i > 0 && !this.ctx.question)) {
        const wh = WH[w];
        this.place({ case: wh.case, det: 'wh', qty: null, cls: wh.cls, value: { parts: [rootPart('zen')] }, of: null, which: null });
        continue;
      }
      if (PRONOUN_FORMS[w] && !(w === 'az' && !this.isPronounAz(i))) {
        const pf = PRONOUN_FORMS[w];
        this.place(dictNP(pf.case, pf.root));
        continue;
      }
      if (PARTICLES.has(w)) { this.particles.add(w); continue; }
      if (IGNORE.has(w)) continue;

      const a = analyzeWord(w);
      if (!a) {
        if (t.cap && i > 0 || t.cap && !analyzeWord(w)) {
          const n = analyzeName(t.raw);
          this.closeNP([{ kind: 'lit', value: n.name }], n.case, { name: true });
        } else this.ctx.unknown.push(t.raw);
        continue;
      }
      if (a.kind === 'verb' && !p.value && !(a.root === 'sav' && hasInfinitive)) {
        p.value = { parts: [rootPart(a.root)] };
        this.verbRoot = a.root;
        if (a.form === 'past') p.tense = 'past';
        if (a.form === 'imp') p.mood = 'must';
        if (a.potential) p.mood = 'can';
        if (a.person === 'tun' && a.form !== 'imp') this.personSubject = 'tun';
        // particle prefixed on the verb itself: "kikapcsol"
        const pre = ['ki', 'le', 'be'].find((x) => w.startsWith(x) && HU_PARTICLE_VERBS[a.root]?.[x]);
        if (pre) this.particles.add(pre);
        continue;
      }
      if (a.kind === 'verb') continue; // second verb (or modal "tud"): ignore
      if (a.kind === 'adj') {
        const next = toks[i + 1];
        const nextA = next?.t === 'word' ? analyzeWord(next.v) : null;
        if (!a.adverb && nextA?.kind === 'noun') { this.pending.mods.push(a.root); continue; }
        c.manners.push({ neg: false, value: { parts: [rootPart(a.root)] } });
        continue;
      }
      // noun
      const next = toks[i + 1];
      const nextA = next?.t === 'word' ? analyzeWord(next.v) : null;
      // "a gép kódja": a bare noun before a 3rd-person possessed noun is its possessor
      if (a.case === 'su' && !a.poss && nextA?.kind === 'noun' && nextA.poss === 'dit') {
        const pd = this.pending;
        this.pending = this.freshPending();
        this.possessor = { case: 'di', det: pd.det, qty: a.plural ? 'plural' : pd.qty, cls: classOf([rootPart(a.root)]), value: { parts: [...pd.mods.map(rootPart), rootPart(a.root)] }, of: null, which: null };
        continue;
      }
      if (a.case === 'su' && !a.plural && !a.poss && nextA?.kind === 'noun' && !SPECIAL_NP[next.v] && !a.compound) { this.pending.mods.push(a.root); continue; }
      const head = a.compound ? a.compound.map(rootPart) : [rootPart(a.root)];
      this.closeNP(head, a.case, { plural: a.plural, poss: a.poss });
    }

    // Separable particles can change the verb: "kapcsold ki" (turn off) vs "kapcsold be" (turn on)
    if (this.verbRoot && HU_PARTICLE_VERBS[this.verbRoot]) {
      for (const pt of this.particles) {
        const alt = HU_PARTICLE_VERBS[this.verbRoot][pt];
        if (alt) p.value = { parts: [rootPart(alt)] };
      }
    }
    if (!p.value) {
      p.value = { parts: [rootPart('zen')] };
      if (!copula && !c.manners.length && !this.nominatives.length) this.ctx.notes.push('No verb recognised; used "zen" (be).');
    }

    // Subject: first nominative NP; others become objects
    const [subj, ...others] = this.nominatives;
    for (const o of others) { o.case = c.args.some((a) => a.case === 'te') ? 'ga' : 'te'; c.args.push(o); }
    if (this.ctx.imperative && !subj && !this.ctx.complement && !p.mood && p.tense === 'present') p.mood = 'must';
    let subject = subj ?? (this.personSubject ? dictNP('su', this.personSubject) : null);
    if (subject) {
      const h = subject.value.parts?.length === 1 ? subject.value.parts[0].value : null;
      if (h === 'min' && p.mood !== 'must') subject = null;
      else if (h === 'tun' && p.mood === 'must') subject = null;
    }
    c.subject = subject ?? { implicit: 'speaker' };
    return finalizeClause(c, this.ctx.notes);
  }

  /** "az" is an article when a noun-ish word follows, otherwise the pronoun "that/it". */
  isPronounAz(i) {
    const next = this.toks[i + 1];
    if (!next) return true;
    if (next.t !== 'word') return next.t !== 'num' && next.t !== 'lit';
    if (ALL.has(next.v)) return false;
    const a = analyzeWord(next.v);
    return !a || a.kind === 'verb';
  }
}

function analyzeTokens(tokens, ctx) {
  if (tokens[0]?.t === 'word' && tokens[0].v === 'ha') {
    let k = tokens.findIndex((t, n) => n > 0 && ((t.t === 'punct' && t.v === ',') || (t.t === 'word' && t.v === 'akkor')));
    if (k === -1) k = tokens.length;
    const then = tokens.slice(k + 1).filter((t) => !(t.t === 'word' && t.v === 'akkor'));
    return {
      kind: 'if',
      condition: analyzeTokens(tokens.slice(1, k), { ...ctx, complement: true }),
      then: then.length ? analyzeTokens(then, ctx) : analyzeTokens(tokens.slice(1, k), ctx),
    };
  }
  // Commas before "hogy" / relative pronouns are not clause separators
  return splitCoordination(tokens, {
    andWords: new Set(['és', 'meg']),
    orWords: new Set(['vagy']),
    hasVerb,
    makeClause: (toks) => new ClauseAnalyzer(toks, ctx).run(),
  });
}

/**
 * @param {string} text Hungarian input
 * @returns {{ meanings: Array<{question, body}>, unknown: string[], notes: string[] }}
 */
export function hungarianToMeaning(text) {
  const unknown = [];
  const notes = [];
  const meanings = splitSentences(tokenize(text, { decimalComma: true })).map(({ tokens, end }) => {
    const question = end === '?';
    const first = tokens[0]?.t === 'word' ? tokens[0].v : '';
    const wh = question && first in WH;
    const body = analyzeTokens(tokens, { question, imperative: end === '!', unknown, notes });
    return { question: question ? (wh ? 'wh' : 'yes_no') : null, body };
  });
  return { meanings, unknown, notes };
}
