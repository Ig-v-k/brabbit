# 0007. A track's date is the first release of the song

- Status: Accepted
- Date: 2026-12-10

## Context

`date` was documented as the album release date, but the data mixed album and single dates (one Recovery track fell
into 2011, the album into 2010). Years drive the evolution trend and the per-year MATTR. An album is a collection of
songs; each song exists, and is dated, on its own.

## Decision

- `date` = the first release of the song itself, on whatever release it appeared first (single, album, soundtrack).
  `album` stays the album the track belongs to.
- Verification source: MusicBrainz (`tools/release-dates.js`, recording search, live takes and DJ mixes excluded).
- **Earliest evidence wins:** a full MusicBrainz date replaces the data date only when it is earlier
  (`--apply`). A later or year-only MusicBrainz date never replaces data; such cases are reported for manual review.
- The tool never runs on the page; run it when adding tracks and before a release.

## Consequences

Songs are independent of album dates; a single released before its album counts in its own year. Regional release
differences of a day can move a date to the earliest region; years, which the metrics use, are rarely affected.
MusicBrainz can lack precise dates (13 tracks year-only at adoption): those keep the data date until checked by hand.

## Alternatives

Album date for every track: simpler, but contradicts "each song has its own date". Auto-replacing with any MusicBrainz
date: MusicBrainz is sometimes later than the known digital release (e.g. a single released two days earlier).
