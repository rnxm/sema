// Token benchmark (v2.0): `npm run bench` (after `npm install`, which only installs js-tiktoken for this script).
//
//   npm run bench                    token totals for the corpus: English, JSON, SEMA-wire, SEMA-voice, agent frame
//   npm run bench -- --verbose       one line per message
//   npm run bench -- --check         every wire word must be 1 token (with a leading space) in o200k and cl100k
//
// With ANTHROPIC_API_KEY set, Claude's count is added through the token-counting endpoint
// (model: SEMA_BENCH_MODEL, default claude-sonnet-5-5). The endpoint counts a whole request, so a
// baseline request with the text "x" is subtracted.

import { CORPUS } from '../bench/corpus.js';
import { parseWire, toVoice, WIRE_FUNCTION_WORDS } from '../src/core/wire.js';
import { toAgentFrame } from '../src/agent/frame.js';
import { toEnglish } from '../src/core/english.js';
import { WIRE_WORDS } from '../src/data/wire.js';

const args = new Set(process.argv.slice(2));

let Tiktoken, o200k, cl100k;
try {
  ({ Tiktoken } = await import('js-tiktoken/lite'));
  o200k = (await import('js-tiktoken/ranks/o200k_base')).default;
  cl100k = (await import('js-tiktoken/ranks/cl100k_base')).default;
} catch {
  console.error('js-tiktoken is missing. Run `npm install` first (it is a dev dependency used only by this script).');
  process.exit(1);
}
const enc = { o200k: new Tiktoken(o200k), cl100k: new Tiktoken(cl100k) };
const count = (name, text) => enc[name].encode(text).length;

if (args.has('--check')) {
  const bad = [];
  for (const w of [...Object.values(WIRE_WORDS), ...WIRE_FUNCTION_WORDS]) {
    for (const name of Object.keys(enc)) if (count(name, ' ' + w) !== 1) bad.push(`${w} (${name}: ${count(name, ' ' + w)})`);
  }
  console.log(bad.length ? `Not single-token:\n  ${bad.join('\n  ')}` : 'All wire words and function words are single tokens in o200k and cl100k.');
  process.exit(bad.some((b) => Object.values(WIRE_WORDS).includes(b.split(' ')[0])) ? 1 : 0);
}

async function claudeCounter() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const model = process.env.SEMA_BENCH_MODEL ?? 'claude-sonnet-5-5';
  const base = (process.env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com').replace(/\/$/, '');
  const raw = async (text) => {
    const res = await fetch(`${base}/v1/messages/count_tokens`, {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: text }] }),
    });
    if (!res.ok) throw new Error(`count_tokens: HTTP ${res.status} ${await res.text()}`);
    return (await res.json()).input_tokens;
  };
  const baseline = (await raw('x')) - 1;
  return { model, count: async (text) => (await raw(text)) - baseline };
}

const forms = {
  English: (c) => c.en,
  'JSON (hand-written)': (c) => c.json,
  'SEMA-wire': (c) => c.wire,
  'SEMA-english': (c) => toEnglish(c.wire),
  'SEMA-voice': (c) => { try { return toVoice(c.wire); } catch { return null; } },
  'Agent frame JSON': (c) => JSON.stringify(toAgentFrame(parseWire(c.wire))),
};

const claude = await claudeCounter().catch((e) => { console.error(e.message); return null; });
const tokenizers = Object.keys(enc);
const totals = {};
const rows = [];
for (const [form, get] of Object.entries(forms)) {
  totals[form] = { n: 0, o200k: 0, cl100k: 0, claude: 0 };
  for (const c of CORPUS) {
    const text = get(c);
    if (text === null) continue;
    const t = totals[form];
    t.n++;
    for (const name of tokenizers) t[name] += count(name, text);
    if (claude) t.claude += await claude.count(text);
    if (args.has('--verbose')) rows.push([form, count('o200k', text), text]);
  }
}

if (args.has('--verbose')) for (const [form, n, text] of rows) console.log(`${String(n).padStart(3)}  ${form.padEnd(20)} ${text}`);

const cols = [...tokenizers, ...(claude ? ['claude'] : [])];
console.log(`\nSEMA token benchmark: ${CORPUS.length} agent messages (bench/corpus.js)${claude ? `, Claude model ${claude.model}` : ''}\n`);
console.log(`${'Form'.padEnd(22)}${'msgs'.padStart(5)}${cols.map((c) => c.padStart(9)).join('')}   vs English (o200k, same messages)`);
for (const [form, t] of Object.entries(totals)) {
  // Compare against English on the same subset (SEMA-voice skips messages with open-class words).
  const subset = CORPUS.filter((c) => forms[form](c) !== null);
  const enSame = subset.reduce((s, c) => s + count('o200k', c.en), 0);
  const pct = Math.round(((t.o200k - enSame) / enSame) * 100);
  console.log(`${form.padEnd(22)}${String(t.n).padStart(5)}${cols.map((c) => String(t[c]).padStart(9)).join('')}   ${pct >= 0 ? '+' : ''}${pct}%`);
}
if (!claude) console.log('\nSet ANTHROPIC_API_KEY to add Claude token counts.');
