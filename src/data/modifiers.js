// SEMA v1.5 modifier inventory (spec §4). Pure data, consumed by the core and the translators.
//
// Each slot lists its modifiers in the order they may appear inside a block.
// `en` / `hu` are short gloss labels used in interlinear glosses.

export const CASES = {
  su: { name: 'subject', frame: 'subject', en: 'SUBJ', hu: 'ALANY', enPrep: '', huLabel: 'alany' },
  te: { name: 'object', frame: 'object', en: 'OBJ', hu: 'TÁRGY', enPrep: '', huLabel: 'tárgy' },
  ga: { name: 'target', frame: 'to', en: 'TO', hu: 'CÉL', enPrep: 'to', huLabel: 'cél' },
  fo: { name: 'source', frame: 'from', en: 'FROM', hu: 'FORRÁS', enPrep: 'from', huLabel: 'forrás' },
  ni: { name: 'location', frame: 'at', en: 'AT', hu: 'HELY', enPrep: 'at', huLabel: 'hely/idő' },
  vi: { name: 'instrument', frame: 'with_tool', en: 'WITH', hu: 'ESZKÖZ', enPrep: 'with', huLabel: 'eszköz' },
  di: { name: 'possessor', frame: 'of', en: 'OF', hu: 'BIRTOKOS', enPrep: 'of', huLabel: 'birtokos' },
};

export const DETERMINERS = {
  da: { name: 'def', en: 'the', hu: 'a(z)', label: 'DEF' },
  nu: { name: 'indef', en: 'a', hu: 'egy', label: 'INDEF' },
  ku: { name: 'wh', en: 'which', hu: 'melyik', label: 'WH' },
};

export const QUANTITIES = {
  mo: { name: 'plural', en: 'multiple', hu: 'több', label: 'PL' },
  to: { name: 'all', en: 'all', hu: 'minden', label: 'ALL' },
};

export const CLASSIFIERS = {
  ka: { name: 'thing', en: 'thing', hu: 'dolog', label: 'THING' },
  pe: { name: 'person', en: 'person', hu: 'személy', label: 'PERSON' },
  sa: { name: 'state', en: 'state', hu: 'állapot', label: 'STATE' },
  lo: { name: 'place', en: 'place', hu: 'hely', label: 'PLACE' },
};

export const TENSES = {
  na: { name: 'present', label: 'PRES', hu: 'JELEN' },
  pa: { name: 'past', label: 'PAST', hu: 'MÚLT' },
  fu: { name: 'future', label: 'FUT', hu: 'JÖVŐ' },
};

export const ASPECTS = {
  go: { name: 'progressive', label: 'PROG', hu: 'FOLYAMATOS' },
  ja: { name: 'perfect', label: 'PERF', hu: 'BEFEJEZETT' },
};

export const MOODS = {
  li: { name: 'can', label: 'CAN', hu: 'LEHET' },
  de: { name: 'must', label: 'MUST', hu: 'KELL' },
};

/** Standalone structural words (spec §4.4). */
export const STRUCTURAL = {
  ku: { role: 'yes/no question opener', en: 'QUESTION', hu: 'KÉRDÉS' },
  ke: { role: 'subordinate clause opener', en: 'THAT', hu: 'HOGY' },
  hi: { role: 'conditional opener', en: 'IF', hu: 'HA' },
  zo: { role: 'group opener', en: '(', hu: '(' },
  ze: { role: 'scope closer', en: ')', hu: ')' },
  ce: { role: 'AND', en: 'AND', hu: 'ÉS' },
  jo: { role: 'OR', en: 'OR', hu: 'VAGY' },
  we: { role: 'spoken literal opener', en: 'LITERAL', hu: 'BETŰZÉS' },
};

export const NEG = 'ru';
export const PRED_ANCHOR = 'va';
export const PROP_ANCHOR = 'la';

/** Every distinct CV modifier (should be 33 per spec). */
export const ALL_MODIFIERS = [
  ...new Set([
    ...Object.keys(CASES), ...Object.keys(DETERMINERS), ...Object.keys(QUANTITIES),
    ...Object.keys(CLASSIFIERS), ...Object.keys(TENSES), ...Object.keys(ASPECTS),
    ...Object.keys(MOODS), ...Object.keys(STRUCTURAL), NEG, PRED_ANCHOR, PROP_ANCHOR,
  ]),
];
