# AGENTS.md

Operating manual for AI agents (and humans) working on **brabbit**. This file is the single source of agent rules;
tool-specific files (`CLAUDE.md`) only point here. When a rule here conflicts with a habit, the rule wins.

## Mission

brabbit is a fan project: **the most accurate and illustrative word statistics of Eminem songs**. Every number must
be reproducible from the code, explained in one line on the page, and documented in [docs/METRICS.md](docs/METRICS.md).
Accuracy beats features: a wrong number is a bug, an unexplained number is a bug.

## Read before you change anything

| You are about to... | Read first |
|---|---|
| change any code | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (layers, dependency rules) |
| add or change a metric, tokenizer, word list | [docs/METRICS.md](docs/METRICS.md) (definitions, methodology versioning) |
| add or fix a track | [docs/DATA.md](docs/DATA.md) (data contract, lyrics tool) |
| make a decision that is hard to reverse | [docs/adr/](docs/adr/README.md) (write an ADR) |
| start a session, pick the next thing to do | [docs/JOURNAL.md](docs/JOURNAL.md) (latest state), [docs/ROADMAP.md](docs/ROADMAP.md) |
| commit, version, release | [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) |

## Commands

```sh
npm test                      # unit tests (node:test, Node 18+), must stay green
npm run check                 # repository checks: changelog format, docs links, ADR index
npm run hooks                 # once per clone: enable the commit-msg hook (.githooks)
node tools/brabbit.js help    # lyrics tool: add / update / check / fix tracks in public/data.js
npm run dictionary            # refresh public/syllables.js (per release, after adding tracks)
npm run dates                 # verify track dates against MusicBrainz (--apply: earlier dates only)
npm run suggest               # songs not in the data yet (docs/SUGGEST.md; schedule: tools/suggest-tracks/schedule.ps1)
```

No build step and no runtime dependencies ([ADR-0002](docs/adr/0002-no-build-no-dependencies.md)). Open
`index.html` in a browser to see the result.

## Architecture rules (short version)

1. **One module, one job; one function, one task.** If a description needs "and", split it.
2. **Pure core.** Text rules, tokenization, lexicons, metrics and aggregation never touch the DOM, files or globals
   other than their own namespace. They are testable in Node.
3. **Dependencies point inwards:** UI → stats → metrics → tokenizer → lexicon. Tools (CLI, checks) use the core,
   the core never knows about tools or UI.
4. **Data is data.** `public/data.js` holds only `{track, album, date, text}` records; it is written through the lyrics
   tool (`Lyrics.dataSource`), never by hand-crafted string edits.
5. **Universal functions:** take plain values (text, word arrays, records), return plain values. No hidden state,
   no formatting for display inside metric functions.

Full version and the current-vs-target module map: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Workflow (definition of done)

1. Branch from `master`: `feat/…`, `fix/…`, `data/…`, `docs/…`, `refactor/…`, `chore/…`.
2. Change code **with tests** (red before the fix when fixing a bug).
3. If a metric value can change: update [docs/METRICS.md](docs/METRICS.md) (definition and the methodology log).
4. Add a line to `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for anything a reader of the site would notice.
5. New architectural decision → new ADR, listed in [docs/adr/README.md](docs/adr/README.md).
6. `npm test` and `npm run check` green.
7. At the end of a session: a dated entry in [docs/JOURNAL.md](docs/JOURNAL.md) (done, numbers, decisions, open, next).
8. Commit with [Conventional Commits](CONTRIBUTING.md#commit-messages): `type(scope): summary`.

## Hard rules

- **Never write song lyrics** into docs, tests, issues, commit messages or examples. Tests use invented text.
  Lyrics live only in `public/data.js` and are added by the maintainer via `lyrics.txt` + the lyrics tool.
- Do not change a metric's formula silently: methodology changes are logged in METRICS.md and CHANGELOG.
- Do not add dependencies, bundlers or frameworks without an ADR.
- Do not edit generated or vendored content by hand (`public/data.js` formatting is owned by the lyrics tool).
- Do not push, tag or release without the maintainer's request.

## Where things are

```
index.html                 page: metric blocks and their one-line explanations (references)
public/data.js             tracks: [{track, album, date: "dd.mm.yyyy", text}]
public/syllables.js        generated syllable dictionary (npm run dictionary, never by hand)
public/js/lyrics.js        text rules: normalize, validate, serialize data.js (browser + Node)
public/js/core/            Lexicon, Collections, Tokenizer, Metrics, Stats (pure, browser + Node)
public/js/ui/              Format, Dom and one module per page block (pure text + render)
public/js/version.js       page version, equal to package.json
public/js/main.js          composition root: data -> songs -> page blocks
tools/brabbit.js           lyrics tool: Node API + CLI
tools/suggest-tracks.js    songs missing from the data: MusicBrainz catalogue, cache, notifiers
tools/checks/              repository checks (commit message, changelog, docs links, ADR index)
tests/                     node:test unit tests
docs/                      architecture, metrics, data, roadmap, ADRs
```
