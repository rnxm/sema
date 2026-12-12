# SEMA Playground

A browser playground for **SEMA v1.5**, a deterministic, speakable command language.

- **SEMA → English / Magyar**: literal translation, word-by-word gloss, stress guide, AST tree, JSON execution frame, round-trip check.
- **English → SEMA** and **Magyar → SEMA**: best-effort rule-based translation, with unknown words reported.
- Example gallery (spec §9 and §10.4), searchable root dictionary, and the spec's conformance self-test.

Translations into English and Hungarian are literal: they tell you what a sentence could mean, not how a native speaker would say it.

## Run

```sh
npm start   # http://localhost:8080
npm test
```

No dependencies and no build step: it is static HTML + ES modules, so any static host (e.g. GitHub Pages from the repo root) works.

## Contributing

See [AGENTS.md](AGENTS.md) for the architecture, module boundaries and common tasks, and
[docs/decisions.md](docs/decisions.md) for how gaps in the spec were resolved.
