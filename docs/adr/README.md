# Architecture Decision Records

One file per decision, numbered, never rewritten after acceptance: a changed decision gets a new ADR that
supersedes the old one (and the old one's status says so). Template: [0000-template.md](0000-template.md).

`npm run check` verifies that every ADR file is listed here.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-no-build-no-dependencies.md) | No build step, no runtime dependencies | Accepted |
| [0003](0003-single-source-of-text-rules.md) | Single source of text rules and data format | Accepted |
| [0004](0004-modular-core.md) | Modular pure core with inward dependencies | Accepted |
| [0005](0005-change-tracking.md) | Change tracking: Conventional Commits, Keep a Changelog, SemVer | Accepted |
| [0006](0006-syllable-dictionary.md) | Syllables from a pinned pronunciation dictionary, refreshed per release | Accepted |
| [0007](0007-track-release-dates.md) | A track's date is the first release of the song | Accepted |
| [0008](0008-track-suggestions.md) | Track suggestions from a cached MusicBrainz catalogue | Accepted |
