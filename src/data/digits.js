// Spoken digit roots (spec §8). `dec` is the decimal point.
export const DIGIT_ROOTS = {
  nul: '0', prim: '1', dus: '2', tris: '3', kvar: '4',
  pent: '5', heks: '6', sep: '7', vos: '8', nov: '9',
};
export const DECIMAL_ROOT = 'dec';
/** Spoken minus sign (v2.0): `negat pent` = -5. Only allowed first. */
export const MINUS_ROOT = 'negat';

const DIGIT_TO_ROOT = Object.fromEntries(Object.entries(DIGIT_ROOTS).map(([r, d]) => [d, r]));

/** "21.5" -> "dus prim dec pent" */
export function digitsToSpoken(value) {
  return [...value].map((ch) => (ch === '.' ? DECIMAL_ROOT : ch === '-' ? MINUS_ROOT : DIGIT_TO_ROOT[ch])).join(' ');
}

export function isDigitRoot(word) {
  return word in DIGIT_ROOTS || word === DECIMAL_ROOT || word === MINUS_ROOT;
}
