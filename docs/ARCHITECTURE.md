# Architecture

brabbit is a static page with a pure JavaScript core. Decisions behind it: [docs/adr/](adr/README.md).

## Principles

| Principle | In practice |
|---|---|
| Single responsibility | A module owns one concern (e.g. tokenization). A function answers one question (e.g. "how many distinct words"). |
| Low coupling | Modules talk through plain values: strings, word arrays, `{track, album, date, text}` records, numbers, plain objects. No shared mutable state. |
| High abstraction | Metrics take a word list, not "a song" or "an album"; aggregation decides what the word list is. The same metric serves a track, an album, a year or the whole catalogue. |
| Pure core | No DOM, no files, no network, no randomness (except explicitly named functions such as `mix`). Everything in the core runs in Node tests. |
| Explicit boundaries | UI formats numbers for people; the core never returns display strings. Tools read/write files; the core never does. |
| One source of truth | Text rules: `lyrics.js`. Metric definitions: `docs/METRICS.md`. Data format: `Lyrics.dataSource`. Version: `package.json` (see ROADMAP). |

## Layers and dependency direction

```
            ┌─────────────┐        ┌──────────────┐
            │  UI (page)  │        │ tools (Node) │   CLI, repository checks
            └──────┬──────┘        └──────┬───────┘
                   ▼                      ▼
            ┌─────────────────────────────────────┐
            │ stats: aggregation over records     │   per track / album / year, trends
            ├─────────────────────────────────────┤
            │ metrics: numbers from a word list   │   TTR, MATTR, NWI, hapax, POS, ...
            ├─────────────────────────────────────┤
            │ tokenizer: text -> words            │   wordsOf
            ├─────────────────────────────────────┤
            │ lexicon: word lists                 │   articles, pronouns, ...
            └─────────────────────────────────────┘
            ┌─────────────────────────────────────┐
            │ lyrics: text rules + data contract  │   normalize, validate, serialize
            └─────────────────────────────────────┘
            ┌─────────────────────────────────────┐
            │ data: public/data.js (records only) │
            └─────────────────────────────────────┘
```

Rules:

1. A layer may use only layers **below** it. `lyrics` and `data` are independent of the statistics stack.
2. Nothing below the UI touches `document`/`window`; nothing outside `tools/` touches `fs`/`process`.
3. A metric function never calls `wordsOf` on its own input twice; it receives words or tokenizes once.
4. New code goes into the layer whose question it answers; if none fits, write an ADR before adding a layer.

## Modules today

| File | Layer(s) | Status |
|---|---|---|
| `public/data.js` | data | ok, written by the lyrics tool |
| `public/js/lyrics.js` | lyrics | ok, single source of text rules ([ADR-0003](adr/0003-single-source-of-text-rules.md)) |
| `public/js/core/annotations.js` | lexicon (text marks) | ok: `Annotations`, the one pattern of non-sung marks, used by `Tokenizer` and `Lyrics` |
| `public/js/core/lexicon.js` | lexicon | ok: `Lexicon`, word lists only |
| `public/js/core/collections.js` | shared helpers | ok: `Collections`, generic array helpers, no domain knowledge |
| `public/js/core/tokenizer.js` | tokenizer | ok: `Tokenizer.wordsOf` |
| `public/js/core/metrics.js` | metrics | ok: `Metrics`, every function takes a word array |
| `public/js/core/stats.js` | stats | ok: `Stats`, selections, per-track rows, trends |
| `public/js/ui/format.js` | UI | ok: `Format`, pure display strings |
| `public/js/ui/dom.js` | UI | ok: `Dom`, the only element lookup |
| `public/js/ui/metric-tiles.js`, `summary.js`, `tracks-table.js`, `words-panel.js`, `album-select.js` | UI | ok: one page block each; pure `texts()`/`text()`/`rows()`/`options()` + `render()` |
| `public/js/version.js` | — | ok: `VERSION`, equal to `package.json` |
| `public/js/main.js` | — | ok: composition root only |
| `tools/brabbit.js` | tools | ok: Node API over `lyrics.js` + CLI |
| `tools/checks/*.js` | tools | ok: one check per file, pure `check()` + thin CLI |

## Target module map

Browser scripts stay plain `<script defer>` files (no build, [ADR-0002](adr/0002-no-build-no-dependencies.md)).
Each file exposes **one namespace object** (like `Lyrics`) and `module.exports` the same object for Node.

| Target file | Namespace | Responsibility |
|---|---|---|
| `public/js/core/lexicon.js` | `Lexicon` | word lists and sets; no logic |
| `public/js/core/collections.js` | `Collections` | generic array helpers used by any layer |
| `public/js/core/tokenizer.js` | `Tokenizer` | `wordsOf(text)` and its documented rules |
| `public/js/core/metrics.js` | `Metrics` | functions `(words) -> number or plain object` |
| `public/js/core/stats.js` | `Stats` | records -> word lists per track/album/year, trends, regression |
| `public/js/lyrics.js` | `Lyrics` | unchanged |
| `public/js/ui/format.js` | `Format` | numbers and distributions -> display strings |
| `public/js/ui/*.js` | per block | one page block each (summary, metric tiles, tracks table, dialogs) |
| `public/js/main.js` | — | composition root only: wires data -> stats -> UI blocks |

The page load order follows the layers (lexicon first, main last). Tests import the same files.

## Extension points

- **New metric:** one function in `metrics`, one tile in the UI, one entry in METRICS.md, tests with invented text.
- **New aggregation (e.g. per era):** one function in `stats` that returns records or word lists; metrics stay unchanged.
- **New text rule:** an option or issue in `lyrics.js`, exposed in the CLI by the existing option table.
- **New repository check:** one file in `tools/checks/` exporting `check()`, registered in `tools/checks/index.js`.
