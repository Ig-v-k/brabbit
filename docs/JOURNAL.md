# Journal

One entry per working session, newest first: what was done, what it changed in the numbers, decisions, open
questions and the next step. The journal is the hand-over between sessions (people and agents); CHANGELOG is for
readers of the site, ROADMAP for the plan, ADRs for the reasons.

## 2026-12-17 (toast protocol diagnosis)

### Done

| Area | Result |
|---|---|
| Windows toast | Verified protocol registration in `HKCU\Software\Classes\brabbit-lyrics`; `Start-Process 'brabbit-lyrics:'` opens `lyrics.txt` in the default editor (Notepad); unit tests remain 86/86 |
| Documentation | Added Windows toast troubleshooting and expanded the Russian `lyrics.txt` CLI workflow |
| Data | Added "Untitled" (Recovery) and refreshed the metrics snapshot and syllable dictionary |

### Numbers

Catalogue: 47 tracks after adding "Untitled"; the metrics snapshot is updated from the changed data set.

### Open questions

The notification platform can show or deliver activation differently from the protocol handler. A scheduled task
exit code `0` is not proof that the Windows toast was visible or that its click was delivered.

### Next

When a real click fails, inspect notification/Focus Assist/WpnUserService state and re-run the toast to re-register
`brabbit-lyrics:`. The CLI workflow for adding tracks is now documented end to end.

## 2026-12-14 (toast opens lyrics.txt)

### Branches

`feat/toast-open-lyrics` starts from `feat/suggest-tracks`.

### Done

| Area | Result |
|---|---|
| Track suggestions | a click on the toast (or its "Open lyrics.txt" button) opens `lyrics.txt` in its default app; protocol `brabbit-lyrics:` registered per user by each toast run (`lyrics-link.js`, [SUGGEST.md](SUGGEST.md#schedule-windows)); config key `lyrics` |

### Decisions

- Protocol link instead of a COM activator: Windows opens protocol links from toasts of any app, no process waits.
- `explorer.exe "<file>"` as the command: the file opens in the user's default editor.

### Open questions

- Verified: protocol opens the file (Notepad++). The toast itself could not be shown in this session
  (`WpnUserService` stopped: "notification platform unavailable", also for the old toast); click to be checked by hand.

### Next

Unchanged: merge the chain into `master`, release v2.2.0.

## 2026-12-14

### Branches

`feat/suggest-tracks` starts from `feat/track-dates` (chain: `master ── … ── feat/track-dates ── feat/suggest-tracks`);
merging it into `master` brings the whole chain.

### Done

| Area | Result |
|---|---|
| Track suggestions | `npm run suggest`: MusicBrainz catalogue (official Album/EP groups, all official releases), cached 30 days in `.cache/`, minus the data, 3 daily-seeded picks; notifiers console / json / Windows toast; `schedule.ps1` registers a Task Scheduler task (daily time and/or logon); optional personal `suggest-tracks.json` ([SUGGEST.md](SUGGEST.md), [ADR-0008](adr/0008-track-suggestions.md)) |

### Numbers

Catalogue 250 songs (15 release groups), 208 not in the data; 42 of 46 data tracks matched, the other 4 are singles,
a soundtrack and a compilation track (outside the default types). First fetch about 2 minutes, cached runs about 1 s.

### Decisions

- Title-only matching (case, quotes, apostrophes, `feat.` ignored); censored spellings can appear twice.
- Toast XML passed to PowerShell as base64: typographic quotes in titles are string delimiters in PowerShell.

### Next

1. Merge the chain into `master`, release v2.2.0 (unchanged from 2026-12-10).
2. Phase 4 coverage table can reuse the suggest catalogue.

## 2026-12-10

### Branches

Work is not pushed from the working machine; it travels as a git bundle (`git bundle create ... --all`). Each branch
starts from the previous one:

```
master ── docs/project-control (v2.1.0) ── feat/accuracy ── feat/syllable-dictionary ── feat/track-dates
```

`feat/track-dates` holds everything; merging it into `master` brings the whole chain. Tags: `v2.0.0` (405ab50),
`v2.1.0` (eea5579).

### Done

| Area | Result |
|---|---|
| Lyrics tool | `public/js/lyrics.js` (text rules) + `tools/brabbit.js` (Node API, CLI), `lyrics.txt` template |
| Project control | AGENTS.md, ARCHITECTURE, METRICS, DATA, ROADMAP, CONTRIBUTING, CHANGELOG, ADR 0001-0007, README.ru; checks for commit messages, changelog, docs links, ADR index (hook + CI) |
| Release | v2.1.0 (lyrics tool, project control, "The Monster", "Just Lose It") |
| Phase 1 — modular core | `utils.js` split into `core/` (Lexicon, Collections, Tokenizer, Metrics, Stats); `main.js` split into `ui/` blocks with pure text builders; single version source. Snapshot of every page number and all 14 rendered selections identical before and after |
| Phase 2 — accuracy | annotations are not words; whole-word repeats are words; POS coverage shown; pronoun ratio defined without "you"; small-selection note; syllables from the CMU dictionary; track dates = first release, verified against MusicBrainz |

### Effect on the numbers (whole catalogue, methodology 2.0 → 2.1)

| Change | Words | Unique | MATTR | Other |
|---|---|---|---|---|
| start | 37,785 | 4,981 | 68.018% | |
| annotations removed (4 tracks) | 37,769 | 4,971 | 68.006% | |
| whole-word repeats kept (20 tracks) | 37,967 | 4,971 | 67.727% | |
| CMU syllables (97.1% of words) | | | | 1.258 → 1.248 syllables per word |
| first-release dates (6 tracks) | | | | evolution +3.19 → +3.20 pp per decade, year 2011 gone |

Validation: the old syllable heuristic is exact for 87.5% of dictionary words (mean absolute error 0.126); the POS
dictionary recognizes 57.9% of words.

### Decisions

- `date` = first release of the song itself; the album is only the collection it belongs to (ADR-0007).
- Dates: MusicBrainz as the verification source, earliest evidence wins, never a later or year-only date.
- Syllables: CMU Pronouncing Dictionary pinned to a commit, subset in `public/syllables.js`, refreshed per release,
  no runtime API (ADR-0006).
- Versions: major = methodology break, minor = feature, patch = fixes and data (ADR-0005).

### Open questions

- 15 tracks have only a year in MusicBrainz (`npm run dates` → `partial`); their dates stay as they are until checked
  by hand. Notable: "My Name Is" (MusicBrainz 1998, data 25.01.1999), "My Darling" (MusicBrainz 2005, a leak?).
- Release of the work after v2.1.0: v2.2.0 (new features, methodology 2.1) after merging `feat/track-dates`.

### Next

1. Merge the branch chain into `master`, release v2.2.0 (`npm run dates`, `npm run dictionary`, snapshot, tag).
2. Check the 15 year-only dates by hand.
3. Phase 3: inline SVG charts (distributions, evolution), compare two selections.
