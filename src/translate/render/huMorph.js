// Minimal Hungarian morphology: vowel harmony, case suffixes, plural, possessive.
// Deliberately approximate: good enough for literal glosses, not a full grammar.

const BACK = 'aáoóuú';
const FRONT_ROUNDED = 'öőüű';
const VOWELS = 'aáeéiíoóöőuúüű';
const DIGRAPHS = ['dzs', 'sz', 'zs', 'cs', 'gy', 'ly', 'ny', 'ty', 'dz'];

/** 'back' | 'front' | 'rounded' based on the last harmonic vowel. */
export function harmony(word) {
  const w = word.toLowerCase();
  for (let i = w.length - 1; i >= 0; i--) {
    if (BACK.includes(w[i])) return 'back';
    if (FRONT_ROUNDED.includes(w[i])) return 'rounded';
    if ('eé'.includes(w[i])) return 'front';
  }
  return 'front'; // only i/í: usually front (víz -> vizet)
}

// Harmony of a numeral by how its last digit is pronounced (0 nulla … 9 kilenc).
const DIGIT_HARMONY = ['back', 'front', 'rounded', 'back', 'front', 'rounded', 'back', 'front', 'back', 'front'];
export function numberHarmony(num) {
  return DIGIT_HARMONY[Number(num[num.length - 1])] ?? 'front';
}

const pick = (h, back, front, rounded = front) => (h === 'back' ? back : h === 'rounded' ? rounded : front);
const endsInVowel = (w) => VOWELS.includes(w[w.length - 1]);
const lengthen = (w) => (w.endsWith('a') ? w.slice(0, -1) + 'á' : w.endsWith('e') ? w.slice(0, -1) + 'é' : w);

/** Suffix templates per grammatical role. */
const SUFFIX = {
  dat: ['nak', 'nek'],        // to a person / possessor
  sub: ['ra', 're'],          // onto / to a value
  ill: ['ba', 'be'],          // into a place
  abl: ['tól', 'től'],        // from a person
  ela: ['ból', 'ből'],        // out of
  ine: ['ban', 'ben'],        // in a place
  sup: ['on', 'en', 'ön'],    // on
  tem: ['kor', 'kor'],        // at a time
  ins: ['val', 'vel'],        // with
};

function accusative(word) {
  if (endsInVowel(word)) return lengthen(word) + 't';
  if (/(j|l|ly|n|ny|r|s|sz|z|zs)$/.test(word)) return word + 't';
  if (/k$/.test(word) && /[aeoöuü]k$/.test(word)) return word + pick(harmony(word), 'at', 'et'); // plural -k
  return word + pick(harmony(word), 'ot', 'et', 'öt');
}

function instrumental(word) {
  const h = harmony(word);
  const v = pick(h, 'al', 'el');
  if (endsInVowel(word)) return lengthen(word) + 'v' + v;
  const dg = DIGRAPHS.find((d) => word.endsWith(d));
  if (dg) return word.slice(0, -dg.length) + dg[0] + dg + v; // rész -> résszel
  return word + word[word.length - 1] + v;
}

/**
 * Inflect a single Hungarian word.
 * @param {string} word nominative singular
 * @param {{suffix?: keyof SUFFIX | 'acc' | null, plural?: boolean, poss?: 1|2|3|null, override?: {acc?: string, pl?: string}}} o
 */
export function inflect(word, o = {}) {
  let w = word;
  if (o.plural) w = o.override?.pl ?? (endsInVowel(w) ? lengthen(w) + 'k' : w + pick(harmony(w), 'ok', 'ek', 'ök'));
  if (o.poss) {
    const h = harmony(w);
    const vowelEnd = endsInVowel(w);
    if (o.poss === 1) w = vowelEnd ? lengthen(w) + 'm' : w + pick(h, 'om', 'em', 'öm');
    else if (o.poss === 2) w = vowelEnd ? lengthen(w) + 'd' : w + pick(h, 'od', 'ed', 'öd');
    else w = vowelEnd ? lengthen(w) + pick(h, 'ja', 'je') : w + pick(h, 'a', 'e');
  }
  if (!o.suffix) return w;
  if (o.suffix === 'acc') return !o.plural && !o.poss && o.override?.acc ? o.override.acc : accusative(w);
  if (o.suffix === 'ins') return instrumental(w);
  const [b, f, r] = SUFFIX[o.suffix];
  const base = endsInVowel(w) && o.suffix !== 'tem' ? lengthen(w) : w; // óra+kor = órakor
  return base + pick(harmony(w), b, f, r ?? f);
}

/** Suffix a number or quoted literal with a hyphen ("21,5-re", '"Anna"-nak'). */
export function hyphenSuffix(token, suffix, h) {
  if (!suffix) return token;
  if (suffix === 'acc') return `${token}-${pick(h, 'at', 'et')}`;
  if (suffix === 'ins') return `${token}-${pick(h, 'val', 'vel')}`;
  const [b, f, r] = SUFFIX[suffix];
  return `${token}-${pick(h, b, f, r ?? f)}`;
}

export function article(nextWord) {
  return /^[aáeéiíoóöőuúüű15]/i.test(nextWord) ? 'az' : 'a';
}
