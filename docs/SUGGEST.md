# Track suggestions

`tools/suggest-tracks.js` answers one question: **which songs of the artist are not in `public/data.js` yet?** It
builds the catalogue from MusicBrainz (official albums and EPs), subtracts the data, picks a few songs and sends them
to notifiers. It is a maintainer tool, independent of the page and of the metrics ([ADR-0008](adr/0008-track-suggestions.md)).

```sh
npm run suggest                                   # 3 suggestions in the console (same picks all day)
npm run suggest -- --count 5 --order oldest       # five oldest missing songs
npm run suggest -- --all                          # every missing song, oldest first
npm run suggest toast                             # Windows notification instead of console
npm run suggest toast console                     # both (same as -- --notify toast,console)
npm run suggest json                              # machine-readable result for other systems
npm run suggest -- --refresh                      # ignore the cache, read MusicBrainz again
```

Output:

```
brabbit: 208 of 250 catalogue songs are not in the data
Suggested to add:
  1. Title — Album (1999)
  2. ...
```

## How it works

| Step | Module | Rule |
|---|---|---|
| catalogue | `suggest-tracks/source.js` | MusicBrainz browse API: official release groups of the artist (Album, EP; no compilations, live, DJ mixes, soundtracks by default), then the tracks of all official releases of each group (deluxe bonus tracks included). About 2 minutes, one request per second |
| cache | `suggest-tracks/source.js` | `.cache/catalogue.json` (git-ignored), reused for `maxAgeDays` (30); rebuilt when options or rules change; when MusicBrainz fails, a stale cache is used with a warning |
| songs | `suggest-tracks/catalogue.js` | one entry per title (case, quotes, apostrophes and `(feat. …)` ignored), earliest year wins; skits, intros, interludes, instrumentals, remixes, edits, live takes and video tracks dropped |
| missing | `suggest-tracks/catalogue.js` | catalogue titles that are not data titles (same key) |
| picks | `suggest-tracks/pick.js` | `random` (seeded by the date: changes once a day), `oldest`, `newest` |
| delivery | `suggest-tracks/notifiers.js` | `console`, `json`, `toast` (Windows notification through PowerShell, no dependencies; a click opens `lyrics.txt`, `lyrics-link.js`) |

Titles are matched by name only: a data track whose title differs from the official one (a typo, another spelling)
shows up as missing. Censored spellings on some releases can appear as separate songs.

## Configuration

Optional `suggest-tracks.json` in the repo root (git-ignored, personal), or any file with `--config PATH`. Arguments
override the file, the file overrides the defaults. Template: [tools/suggest-tracks/config.example.json](../tools/suggest-tracks/config.example.json).

| Key | Default | Meaning |
|---|---|---|
| `count` | 3 | suggestions per run (`--count`) |
| `order` | `random` | `random`, `oldest`, `newest` (`--order`) |
| `notify` | `["console"]` | notifiers in order (`--notify console,toast`) |
| `maxAgeDays` | 30 | cache lifetime (`--max-age`) |
| `primaryTypes` | `["Album", "EP"]` | MusicBrainz primary types of release groups |
| `secondaryTypes` | `[]` | allowed secondary types, e.g. `["Soundtrack"]` adds "8 Mile"-like soundtracks |
| `exclude` | skits, intros, … | regular expression (case-insensitive) for titles that are not songs |
| `artist` | Eminem's MusicBrainz id | artist |
| `cache`, `data`, `lyrics` | `.cache/catalogue.json`, `public/data.js`, `lyrics.txt` | paths, relative to the config file; `lyrics` opens on a toast click |

## Schedule (Windows)

`tools/suggest-tracks/schedule.ps1` registers a Task Scheduler task for the current user:

```powershell
.\tools\suggest-tracks\schedule.ps1 -Daily 09:00                   # toast every day at 09:00
.\tools\suggest-tracks\schedule.ps1 -AtLogon -Notify console       # console window at logon (waits for a key)
.\tools\suggest-tracks\schedule.ps1 -Daily 20:00 -AtLogon -Count 5 # both triggers
Start-ScheduledTask -TaskName 'brabbit suggest tracks'             # run it now
.\tools\suggest-tracks\schedule.ps1 -Remove
```

A toast shows a one-line title and up to three suggestions, one line each (long titles and albums are cut with `…`,
the year stays): Windows shows at most three text elements in a toast.

```
brabbit · 208/250 not added
1 │ Walk on Water · Revival · 2017
2 │ Drop the Bomb on ’Em · Relap… · 2009
```

### Troubleshooting Windows toasts

- Run `npm run suggest -- toast` in the desktop session. A task result of `0` does not prove that Windows displayed
  the toast; notification settings and Focus Assist may hide it.
- Enable notifications for Windows PowerShell under Windows Settings → System → Notifications. If
  `WpnUserService` is stopped or notifications are unavailable, repair or restart the notification platform before
  checking the toast itself.
- Verify the protocol registration:
  `Get-ItemProperty 'HKCU:\Software\Classes\brabbit-lyrics\shell\open\command'`.
  Its `(default)` value must open `lyrics.txt`, for example
  `explorer.exe "C:\path\to\brabbit\lyrics.txt"`.
- Test the protocol directly: `Start-Process 'brabbit-lyrics:'`. It should open `lyrics.txt` in the default text
  editor. If this works but the toast button does not, re-run `npm run suggest -- toast` so the handler is
  re-registered, then check notification-platform settings.
- Re-run the scheduling script after moving or reinstalling the repository:
  `.\tools\suggest-tracks\schedule.ps1 -Daily 09:00`.
- Remove a stale handler with
  `Remove-Item 'HKCU:\Software\Classes\brabbit-lyrics' -Recurse -Force`, then run the toast once to register it again.

A click on the toast (or its "Open lyrics.txt" button) opens `lyrics.txt` in its default app: paste the lyrics,
save, close and add the track as the template says (`node tools/brabbit.js add ... --file lyrics.txt`). Windows
starts links from toasts, so the toast opens `brabbit-lyrics:`, a protocol each toast run registers for the current
user (`HKCU\Software\Classes\brabbit-lyrics`, no admin) with the absolute path of the file
(`suggest-tracks/lyrics-link.js`). Remove it with `Remove-Item HKCU:\Software\Classes\brabbit-lyrics -Recurse`.

Toasts appear under "Windows PowerShell" in the notification centre. A missed daily run starts when the computer is
on again; the logon trigger waits one minute.

## Use from other code

```js
const {DEFAULTS, suggest} = require('./tools/suggest-tracks.js');
const result = await suggest({...DEFAULTS, count: 5});
// {suggestions: [{track, album, year}], missing, total, catalogueSource, fetched, warning?}
```

A new delivery channel (Telegram, e-mail, a file) is one function in `NOTIFIERS` (`notifiers.js`): it receives the
result and a context with `write` and `run`. Anything that can run a command can also read `--notify json`.
