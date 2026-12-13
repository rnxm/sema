# SEMA-wire primer

Paste this into a system prompt so an agent can read and write SEMA-wire, a compact, deterministic message language. Every message has exactly one parse; a parser and validator are in `src/core/wire.js`.

## Shape

One message per line. A message is a row of segments: optional **flags** (short function words), then a **value**.

- `de start machine`: request (`de`), verb `start`, object `machine`.
- `task 42 pa fail`: subject `task 42`, past (`pa`), verb `fail`.
- `confirm`: a bare first word is the verb ("I confirm").

## Flags

| Flag | Meaning |
| --- | --- |
| `de` / `li` | must (request) / can |
| `pa` `fu` | past, future (present is the default) |
| `go` `ja` | ongoing, completed |
| `ru` | not (scopes over what follows) |
| `va` | marks the verb when nothing else does (`build va pass`) |
| `ga` `fo` `ni` `vi` | to, from, at/in/during, with |
| `su` `te` | subject, object (only needed out of position) |
| `di` | of: `di copper su price` = the price of copper |
| `da` `nu` `to` `mo` | the, a/any, all, several |
| `ku` | first word: yes/no question; after a flag: which (`su ku pe`) |
| `la` | how: `la fast`, `ru la good` |
| `gt lt ge le eq ne` | comparison verbs: `cpu load gt 90` |
| `ke … ze` | that-clause: `know ke pa finish ze` |
| `hi … ze` | if: `hi cpu load gt 90 ze de stop to task` |
| `ce` `jo` | and, or |

## Rules

1. Before the verb, an unflagged phrase is the subject; after the verb, the object. Other roles need a flag.
2. The verb is one word; join compound verbs with `-`.
3. Words with no flag between them form one phrase, head last: `ni room 3`, `de load file config.yaml`.
4. After `ce`/`jo`, a word joins the phrase (`stop machine ce server`); a flag starts a new clause (`de stop machine ce de start server`).
5. Values: numbers (`-5`, `1.5e3`), references (`#12`), JSON (`{"retries":3}`), identifiers without quotes (`config.yaml`, `Anna`, `/tmp/x`), and `"quoted text"` for anything with spaces.
6. Use plain English lemmas for words: `start send search file report user price`.

## Examples

```
de search copper price ni web ce de return 3 result
task 42 pa fail ke ru pa find file config.yaml ze
hi balance lt 0 ze de block account
ku backup pa finish
su ku pe be pa write app.py
ru de delete nu file
de repeat task 42 vi {"delay_min":5}
answer ke pa finish ze ga #12
```
