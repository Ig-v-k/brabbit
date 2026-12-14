# Roadmap

Planned work in order. Each item becomes a branch and, when done, a CHANGELOG line; items that change numbers also
get a methodology log entry in [METRICS.md](METRICS.md#methodology-log). New ideas go to [Ideas](#ideas) first.

Status: `[ ]` planned, `[~]` in progress, `[x]` done (move done items to CHANGELOG and delete them here).
Latest state and hand-over: [JOURNAL.md](JOURNAL.md).

## Next up

1. Merge `feat/track-dates` (contains the whole branch chain) into `master`, release v2.2.0.
2. Check the year-only track dates by hand (phase 2).
3. Phase 3: charts and comparison.

## Phase 0 — Project control

- [x] AGENTS.md, architecture, metrics catalogue, data contract, ADRs, CONTRIBUTING, CHANGELOG
- [x] Conventional Commits hook and CI check, changelog format check, docs link check, ADR index check
- [x] Tags `v2.0.0` (v2.0 commit) and `v2.1.0`
- [ ] GitHub releases from CHANGELOG (on push)
- [ ] Release v2.2.0: phase 1 + phase 2 (methodology 2.1)

## Phase 1 — Modular core

Target map: [ARCHITECTURE.md](ARCHITECTURE.md#target-module-map). Behaviour must not change: every step keeps all
current numbers identical (add a snapshot test of the page numbers for the whole catalogue first).

- [x] Snapshot test: all metric values for the full catalogue, per album and per track (`tools/snapshot.js`)
- [x] `core/lexicon.js`: word lists out of `utils.js`
- [x] `core/tokenizer.js`: `wordsOf`
- [x] `core/metrics.js`: metric functions take a word array (tokenize once per selection, not per metric)
- [x] `core/stats.js`: `trackStats`, `MATTRPeriods`, `evolution`, `linearRegression`, `yearOf`, selections by album
- [x] `core/collections.js`: generic array helpers (`pluck`, `sortBy`, `tally`, `shuffle`)
- [x] Page smoke test: scripts of `index.html` run in order on a DOM stub
- [x] `ui/format.js` + one file per page block; `main.js` becomes the composition root
- [x] Single version source: `public/js/version.js`, equal to `package.json` (enforced by a test)
- [x] Remove `utils.js`; tests import the new modules

## Phase 2 — Accuracy

- [x] Exclude annotations (`[...]`, `*...*`) from the token stream (shared `core/annotations.js`)
- [x] Distinguish reduplication (`bye-bye`) from stutters (`l-l-let`) in the tokenizer
- [x] Syllables: CMU dictionary for known words, heuristic validated (87.5% exact), [ADR-0006](adr/0006-syllable-dictionary.md)
- [x] POS: report the share of `other` and the dictionary coverage next to the POS line
- [x] Pronoun focus: define the ratio when there is no second person word (show "only I" instead of ∞)
- [x] Confidence: the summary warns below 100 words (MATTR window) with the word count
- [x] Track dates = first release of the song, verified against MusicBrainz ([ADR-0007](adr/0007-track-release-dates.md))
- [ ] Check by hand the 15 tracks where MusicBrainz has only a year (`npm run dates` lists them as `partial`)

## Phase 3 — Illustrative statistics

- [ ] Charts for distributions and the evolution trend (no dependencies: inline SVG)
- [ ] Compare two selections side by side (album vs album, era vs era)
- [ ] Per-track detail view with all metrics
- [ ] Shareable URL state (`?album=…`)

## Phase 4 — Data coverage

- [x] Songs missing from the data: `npm run suggest`, notifications on a schedule ([SUGGEST.md](SUGGEST.md))
- [ ] Coverage table: tracks per album in the data vs. on the album (can reuse the suggest catalogue)
- [ ] Data issue template for corrections (title, album, date)

## Ideas

Unscheduled; promote to a phase with a short note on value and cost.

- Rhyme density (multi-syllable rhyme detection)
- Featured artists excluded from the text (needs speaker annotations)
- Word clouds per era
