# Changelog

All notable changes to brabbit. Format: [Keep a Changelog 1.1](https://keepachangelog.com/en/1.1.0/) with an extra
`Data` section for tracks; versions: [SemVer adapted to statistics](docs/adr/0005-change-tracking.md).
Metric methodology changes are also logged in [docs/METRICS.md](docs/METRICS.md#methodology-log).

## [Unreleased]

### Added

- Parts of speech line shows how much of the text the dictionary recognizes.
- The summary warns when a selection is shorter than the 100-word MATTR window.
- Syllables come from the CMU Pronouncing Dictionary for 97.1% of words (the rest is estimated), refreshed
  per release; the syllables line says how many words the dictionary covers.

### Changed

- The page shows the full version number (`v2.1.0`).
- Pronoun focus without any "you" reads "only I" (or "no I or you") instead of ∞.
- Methodology 2.1: annotations such as `[*laughs*]` or `*[Dr Dre]*` are no longer counted as words
  (catalogue: 37,785 → 37,769 words, 4,981 → 4,971 unique).
- Methodology 2.1: whole-word repeats such as `ooh-ooh` or `win-win` count as two words instead of being
  collapsed like a stutter (catalogue: 37,769 → 37,967 words, MATTR 68.01% → 67.73%).

### Data

- Added "Untitled" (Recovery).

## [2.1.0] - 2026-12-10

### Added

- Lyrics tool: shared text rules for the page, tests and a `brabbit` CLI (add, update, remove, fix, check, list,
  show, format) with a Node API; `lyrics.txt` template for pasting new lyrics.
- Copyright notice in the page footer.
- Project control: AGENTS.md, architecture, metrics catalogue, data contract, roadmap, ADRs, contributing guide,
  commit message hook and repository checks in CI.

### Changed

- The page normalizes every track text on load (invisible characters, exotic spaces), which can only remove
  non-words.

### Data

- A track's date is now the first release of the song (ADR-0007), verified against MusicBrainz: "Space Bound"
  2011 → 2010 (album before the single), "Venom", "Insane", "Doomsday Pt. 2", "Godzilla", "The Monster" moved to
  earlier days of the same year.
- Added "The Monster" (The Marshall Mathers LP 2).
- Added "Just Lose It" (Encore).

## [2.0.0] - 2026-11-23

### Added

- Metrics: MATTR, repeat interval, hapax legomena, lexical density, pronoun focus, top content words, average
  syllables per word and average word length.
- Album filter, sortable tracks table, one-line summary.
- Unit tests (node:test) and a GitHub Actions workflow; README; canonical URL.

### Changed

- Tokenization handles apostrophes, hyphens, stutters, digits and accents.

### Fixed

- Unique ratio was shown as a fraction with a percent sign.
- NWI is now total / unique.
- Evolution always said "decreased"; it is now the per-decade MATTR trend with Pearson r.

### Data

- Albums for all tracks, title typos fixed, hidden cyrillic letters removed.

## Legacy 1.x - 2024-03-21 to 2024-04-27

Pre-SemVer page versions 1.64 to 1.81: first page with unique and total words, unique ratio, NWI, syllables, word
length, parts of speech, evolution, top words, word mix, rhyme groups, references; tracks added one by one.

[Unreleased]: https://github.com/Ig-v-k/brabbit/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/Ig-v-k/brabbit/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/Ig-v-k/brabbit/releases/tag/v2.0.0
