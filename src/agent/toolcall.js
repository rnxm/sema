// Bridge between SEMA and tool calls (v2.0).
//   toToolCall(frame)   agent frame of a request -> { name, arguments }  (and-joined requests -> array)
//   fromToolCall(call)  { name, arguments } -> SEMA-wire request text
// Argument names follow the agent frame: object, to, from, at, with_tool. Any other argument travels
// as one embedded JSON object in the `vi` (with) slot: `de retry task 42 vi {"delay_min":5}`.

import { WIRE_FUNCTION_WORDS } from '../core/wire.js';

const SLOT_FLAG = { to: 'ga', from: 'fo', at: 'ni', with_tool: 'vi' };

export function toToolCall(frame) {
  if (Array.isArray(frame)) return frame.flatMap((f) => [toToolCall(f)].flat());
  if (frame.and) return frame.and.flatMap((f) => [toToolCall(f)].flat());
  if (frame.or || frame.if) throw new Error('Only plain or "ce"-joined requests map to tool calls');
  if (typeof frame.action !== 'string') throw new Error('A tool call needs a single-word action');
  const { action, mood, ...args } = frame;
  return { name: action, arguments: args };
}

const WORD_RE = /^[a-z]+$/;
const BARE_RE = /^[A-Za-z0-9_.\/:@+-]+$/;

function value(v) {
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') {
    if (WORD_RE.test(v) && !WIRE_FUNCTION_WORDS.includes(v)) return v;
    if (/^[a-z]+( [a-z]+)+$/.test(v) && v.split(' ').every((w) => !WIRE_FUNCTION_WORDS.includes(w))) return v;
    if (BARE_RE.test(v) && /[^a-z]/.test(v) && !/^-?\d/.test(v) && !v.startsWith('#') && !v.endsWith('.')) return v;
    return JSON.stringify(v).replace(/\\"/g, "'");
  }
  // {"task": 42} is the agent frame's form of the compound `task 42`.
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const keys = Object.keys(v);
    if (keys.length === 1 && /^[a-z]+( [a-z]+)*$/.test(keys[0]) && ['string', 'number'].includes(typeof v[keys[0]])) return `${keys[0]} ${value(v[keys[0]])}`;
  }
  return JSON.stringify(v);
}

/** @param {{name: string, arguments?: object}} call @returns {string} SEMA-wire */
export function fromToolCall({ name, arguments: args = {} }) {
  if (!WORD_RE.test(name) || WIRE_FUNCTION_WORDS.includes(name)) throw new Error(`Tool name "${name}" is not a wire word; use lowercase a-z`);
  const words = ['de', name];
  const rest = {};
  if ('object' in args) words.push(value(args.object));
  for (const [k, v] of Object.entries(args)) {
    if (k === 'object') continue;
    if (k in SLOT_FLAG && k !== 'with_tool') words.push(SLOT_FLAG[k], value(v));
    else rest[k] = v;
  }
  if ('with_tool' in rest && Object.keys(rest).length === 1) words.push('vi', value(rest.with_tool));
  else if (Object.keys(rest).length) words.push('vi', JSON.stringify(rest));
  return words.join(' ');
}
