# 0008. Track suggestions from a cached MusicBrainz catalogue

- Status: Accepted
- Date: 2026-12-14

## Context

The maintainer adds tracks by hand and wants reminders of songs not in the data yet, on a schedule or at logon, and
the same answer for other tools (scripts, other notification systems). The project has no runtime dependencies and
no server ([ADR-0002](0002-no-build-no-dependencies.md)).

## Decision

- A separate maintainer tool `tools/suggest-tracks.js` with pure rules (`catalogue.js`, `pick.js`), one network and
  file module (`source.js`) and pluggable notifiers (`notifiers.js`). The page and the core never use it.
- Catalogue = tracks of all official releases of the artist's official Album/EP release groups in MusicBrainz;
  compilations, live albums, DJ mixes and soundtracks only when configured.
- The catalogue is cached in `.cache/catalogue.json` (git-ignored) for 30 days; the cache records the options and a
  rules version and is rebuilt when they change. A stale cache is used when MusicBrainz is unavailable.
- Matching by normalized title only. Random picks are seeded by the date, so runs on one day agree.
- Delivery: console, JSON and Windows toast via PowerShell; scheduling via Windows Task Scheduler
  (`schedule.ps1`). No notification library.

## Consequences

A scheduled run is instant and works offline after the first fetch (about 2 minutes, one request per second). Title
spelling differences between the data and MusicBrainz show up as missing songs; censored spellings can appear twice.
Toast and scheduling are Windows-only; other systems use `--notify json` or the Node API.

## Alternatives

Recording search per artist: hundreds of remixes and live takes, no album context. A committed catalogue file: goes
stale and adds non-lyrics data to review. A notification package (node-notifier): a dependency for one PowerShell call.
