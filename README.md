![Logo!](/public/logo/logo64.png "brabbit")
# brabbit

[![test](https://github.com/Ig-v-k/brabbit/actions/workflows/test.yml/badge.svg)](https://github.com/Ig-v-k/brabbit/actions/workflows/test.yml)
[![Maintainability](https://api.codeclimate.com/v1/badges/b41e123463c5241a13ae/maintainability)](https://codeclimate.com/github/Ig-v-k/brabbit/maintainability)
[![Hits-of-Code](https://hitsofcode.com/github/Ig-v-k/brabbit?branch=master&label=Hits-of-Code)](https://hitsofcode.com/github/Ig-v-k/brabbit/view?branch=master&label=Hits-of-Code)

English | [Русский](README.ru.md)

A fan project with one goal: **the most accurate and illustrative word statistics of Eminem songs**. Vocabulary
size and richness, repetition, word length, parts of speech and how all of it changed over his career. Every number
is reproducible from the code, explained in one line on the page and defined in the
[metrics catalogue](docs/METRICS.md).

## Run

No build, no dependencies. Open `index.html` in a browser, or serve the folder:

```sh
npx serve .        # or: python -m http.server
```

Pick an album to recalculate every metric for it; click a column header in the tracks table to sort.

## Metrics

Total and unique words, unique ratio (TTR), MATTR, NWI, repeat interval, hapax legomena, syllables, word length,
parts of speech, lexical density, pronoun focus, top words and the evolution of vocabulary richness by year.
Definitions, formulas, limitations and the methodology log: [docs/METRICS.md](docs/METRICS.md).

## Develop

```sh
npm test                      # unit tests (Node 18+)
npm run check                 # changelog format, docs links, ADR index
npm run hooks                 # once per clone: Conventional Commits hook
node tools/brabbit.js help    # lyrics tool (add / update / check / fix tracks)
```

| Document | Contents |
|---|---|
| [AGENTS.md](AGENTS.md) | rules for AI agents and the definition of done |
| [CONTRIBUTING.md](CONTRIBUTING.md) | branches, commit messages, changelog, releases |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | layers, dependency rules, module map |
| [docs/METRICS.md](docs/METRICS.md) | every metric: definition, function, limitations |
| [docs/DATA.md](docs/DATA.md) | data contract, adding tracks, text rules |
| [docs/ROADMAP.md](docs/ROADMAP.md) | planned work by phase |
| [docs/JOURNAL.md](docs/JOURNAL.md) | session log: results, decisions, next steps |
| [docs/adr/](docs/adr/README.md) | architecture decision records |
| [CHANGELOG.md](CHANGELOG.md) | what changed, per version |

## Adding a track

Paste the lyrics into [`lyrics.txt`](lyrics.txt), then:

```sh
node tools/brabbit.js add --track "Title" --album "Album" --date dd.mm.yyyy --file lyrics.txt
npm test
```

Details and the text rules: [docs/DATA.md](docs/DATA.md).

## Lyrics and rights

Song lyrics remain the property of their respective rights holders; they are stored only to compute statistics.
