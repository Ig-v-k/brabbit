# 0006. Syllables from a pinned pronunciation dictionary, refreshed per release

- Status: Accepted
- Date: 2026-12-10

## Context

Syllables were estimated by a vowel-group heuristic. Against the CMU Pronouncing Dictionary it is exact for 87.5% of
the catalogue's words (mean absolute error 0.126 syllables per word). Accuracy is the project's goal, but the page must
stay static, offline and reproducible (ADR-0002).

## Decision

- Source: the CMU Pronouncing Dictionary (`cmusphinx/cmudict`, BSD-style license, notice kept in the generated file).
- `tools/dictionary.js` downloads it pinned to a commit sha, keeps only the words of `public/data.js` and writes
  `public/syllables.js` (`SYLLABLES = {source, words}`); the full 3.6 MB file is never committed.
- `Metrics.syllablesOf(word, dictionary)`: dictionary count when known (minimum 1), heuristic otherwise; the page
  shows the share of words taken from the dictionary.
- Refresh with `npm run dictionary` once per release and after adding tracks; the snapshot shows the effect.
- No runtime API: the page never calls a network service.

## Consequences

Syllable numbers change only when the dictionary file or the data changes, both visible in the diff. New tracks use the
heuristic for unknown words until the next refresh. Slang and names stay estimated (2.9% of words).

## Alternatives

Datamuse or similar APIs at runtime: network, rate limits, numbers not reproducible. Committing the whole dictionary:
3.6 MB for 4.4k used words. A better heuristic only: still wrong for about one word in eight.
