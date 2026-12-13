# SEMA Playground

A browser playground for **SEMA v2.1**, a deterministic language with three forms: **SEMA-voice**, which people speak;
**SEMA-wire**, a compact written form for AI agents that costs fewer tokens than English and keeps JSON's single parse;
and **SEMA-english**, wire with frequency codes (shortest in characters).

- **SEMA → English / Magyar**: literal translation, word-by-word gloss, stress guide, AST tree, JSON execution frame, round-trip check.
- **English → SEMA** and **Magyar → SEMA**: best-effort rule-based translation, with unknown words reported.
- **Wire** and **SEMA-en**: type SEMA-wire or SEMA-english and see the other forms, the agent frame (sparse JSON) and the matching tool call.
- AST trees download as PNG in the current light or dark theme.
- Example gallery (spec §9 and §10.4), searchable root dictionary, and the spec's conformance self-test.

## For agents

- Primer for system prompts (~700 tokens): [docs/agent/primer.md](docs/agent/primer.md)
- Grammar for constrained decoding: [docs/agent/sema-wire.gbnf](docs/agent/sema-wire.gbnf)
- Library: `src/agent/index.js` exports `parseWire`, `serializeWire`, `toWire`, `toVoice`, `toAgentFrame`, `toToolCall`, `fromToolCall` and the frame's JSON Schema.

| 60 agent messages (o200k) | Tokens | vs English |
| --- | --- | --- |
| English, terse | 499 | 0% |
| JSON, hand-written, minified | 843 | +69% |
| SEMA-wire | 456 | −9% |

Translations into English and Hungarian are literal: they tell you what a sentence could mean, not how a native speaker would say it.

## Run

```sh
npm start   # http://localhost:8080
npm test
npm install && npm run bench   # token benchmark (installs js-tiktoken, used only by this script)
```

No runtime dependencies and no build step: it is static HTML + ES modules, so any static host (e.g. GitHub Pages from the repo root) works.

## Contributing

See [AGENTS.md](AGENTS.md) for the architecture, module boundaries and common tasks, and
[docs/decisions.md](docs/decisions.md) for how gaps in the spec were resolved.
