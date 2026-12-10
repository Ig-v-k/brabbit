# Metrics catalogue

The source of truth for every number on the page. Code (`public/js/core/`: `Tokenizer`, `Metrics`, `Stats`) must match this file; a change in one
without the other is a bug. One-line explanations on the page (`index.html`, `#references`) are summaries of these
entries.

**Methodology version: 2.1** (see the [log](#methodology-log)). Numbers are comparable only within one methodology
version.

## Conventions

- *words* = the output of the tokenizer for the selected tracks (all texts joined with spaces).
- Ratios are in `0..1` and shown as percentages; "pp" = percentage points.
- Every metric works on any selection: one track, an album, a year, the whole catalogue.

## Tokenization (`Tokenizer.wordsOf`)

Applied in this order:

0. Annotations removed: `[Chorus]`, `*[Dr Dre]*`, `[*laughs*]`, `*laughs*` (`Annotations`, shared with the text rules). Background vocals in parentheses are sung and stay.
1. Unicode NFD, combining accents removed (`Déjà` → `deja`).
2. Lower case.
3. Curly quotes, `ʼ` and backtick → `'`.
4. Tokens containing a digit are dropped (`2Pac`, `24/7`, `'73`).
5. Stutters collapsed: `x-` is removed when the chain of `x-` ends in a longer word starting with `x` (`L-l-l-let` → `let`, `It-it's` → `it's`); whole-word repeats stay separate words (`bye-bye` → `bye bye`).
6. Every character other than `a-z`, `'` and whitespace splits words (hyphens included: `space-bound` → `space bound`).
7. Apostrophes at word edges removed (`'cause` → `cause`, `lookin'` → `lookin`), inner ones kept (`don't`).

Known limitations (tracked in [ROADMAP](ROADMAP.md#phase-2--accuracy)):
- `it's` and `its` are different words (intended), but `gonna` is not expanded.

## Vocabulary

| Metric | Function | Definition | Reads as | Limitations |
|---|---|---|---|---|
| Total | `total` | number of words | text length | — |
| Unique | `unique` | number of distinct words | vocabulary size | grows with length |
| Unique ratio (TTR) | `uniqueRatio` | unique / total | share of distinct words | falls as texts get longer: compare equal lengths only |
| MATTR | `MATTR` | mean TTR of every window of 100 consecutive words | length-independent richness | texts ≤ 100 words fall back to plain TTR |
| NWI | `NWI` | total / unique | "a new word every N words"; lower = denser | inverse of TTR, same length bias |
| Repeat interval | `repeatInterval` | mean distance in words between two consecutive uses of the same word | low = hooks, refrains | 0 when nothing repeats |
| Hapax legomena | `hapax` | words used exactly once; count and share of unique | one-time vocabulary | share falls with length |
| Top words | `topWords` | most frequent words; `contentOnly` skips function words | what the text is about | ties keep first-seen order |

## Form

| Metric | Function | Definition | Limitations |
|---|---|---|---|
| Syllables | `syllablesOf`, `syllables`, `syllableCoverage`, `averageOf` | count from the CMU Pronouncing Dictionary (`public/syllables.js`, [ADR-0006](adr/0006-syllable-dictionary.md)), minimum 1; words not in it (2.9%: slang, names) use `estimateSyllables`: vowel groups (`aeiouy`) minus a silent final `e` (not after a vowel, not `-le`), minimum 1; distribution and weighted mean | the heuristic alone is exact for 87.5% of dictionary words (mean absolute error 0.126) |
| Characters | `characterCount`, `averageOf` | letters per word, apostrophes not counted; distribution and weighted mean | — |

## Style

| Metric | Function | Definition | Limitations |
|---|---|---|---|
| Parts of speech | `pos`, `posCounts`, `posCoverage` | dictionary lookup in order article, determiner, pronoun, preposition, conjunction, auxiliary, verb, interjection; the rest is `other`; coverage = share of words not `other`, shown next to the shares | context-free: `like` is always a preposition, `that` always a determiner; `other` is mostly nouns and adjectives |
| Lexical density | `lexicalDensity` | share of words that are not function words (articles, determiners, prepositions, conjunctions, pronouns, auxiliaries, interjections) | depends on the word lists |
| Pronoun focus | `pronounFocus` | counts of first person (`i`, `me`, `my`, ...) and second person (`you`, `your`, `ya`, ...) words; ratio = first / second, `null` without a second person word (shown as "only I" or "no I or you") | — |

## Time

| Metric | Function | Definition | Limitations |
|---|---|---|---|
| Year | `yearOf` | year from `dd.mm.yyyy` | first release of the song ([ADR-0007](adr/0007-track-release-dates.md)), not the date of writing |
| Periods | `MATTRPeriods` | MATTR of all texts of a year pooled together | years with one short track are noisy |
| Evolution | `evolution`, `linearRegression` | least-squares slope of **per-track** MATTR by year ×10 = pp per decade; Pearson `r`; trend `increased`/`decreased` when \|change\| ≥ 1 pp, else `stable`; `n/a` for one year | per-track points vs pooled periods are different views, both shown |

## Small selections

Below 100 words (the MATTR window) MATTR equals the plain unique ratio; the summary then says so with the word count.

## Per track (tracks table)

`Stats.trackStats(song)` → `{track, album, year, total, unique, ratio, mattr}` with the definitions above.

## Adding or changing a metric

1. Write the entry here first: definition, function, reading, limitations.
2. Implement it as a pure function of a word list (see [ARCHITECTURE](ARCHITECTURE.md#extension-points)).
3. Tests with invented text covering the edge cases listed under limitations.
4. A one-line explanation on the page.
5. If existing numbers change, add a line to the methodology log and to CHANGELOG (`Changed`), and bump the
   methodology version: minor for a refinement, major when numbers are no longer comparable.

## Methodology log

| Version | Date | Change |
|---|---|---|
| 2.1 | 2026-12-10 | annotations are not words (catalogue: −16 words in 4 tracks, −10 unique, MATTR 68.018% → 68.006%); whole-word repeats such as `ooh-ooh` are separate words, no longer collapsed like stutters (+198 words in 20 tracks, MATTR → 67.727%); syllables from the CMU dictionary for 97.1% of words (average 1.258 → 1.248 per word) |
| 2.0 | 2026-11-23 | TTR shown as a ratio (was a fraction with %); NWI = total / unique; evolution = per-decade MATTR trend with `r` (was always "decreased"); tokenizer handles apostrophes, hyphens, stutters, digits, accents; new: MATTR, repeat interval, hapax, lexical density, pronoun focus, top content words, average syllables and word length |
| 1.x | 2024 | initial metrics: unique, total, unique ratio, NWI, syllables, characters, POS, evolution, top words |
