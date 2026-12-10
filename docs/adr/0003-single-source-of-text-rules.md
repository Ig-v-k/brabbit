# 0003. Single source of text rules and data format

- Status: Accepted
- Date: 2026-12-10

## Context

Lyrics are pasted from many sources with line breaks, invisible characters and cyrillic look-alike letters, which
silently distort word counts. Rules were spread between manual habits and a test.

## Decision

`public/js/lyrics.js` (`Lyrics`) is the only place that defines how a lyrics text is normalized and validated and how
`public/data.js` is serialized (`Lyrics.dataSource`, byte-identical with the current file). The page, the tests and
the lyrics tool (`tools/brabbit.js`) all use it. `public/data.js` is written only through the tool.

## Consequences

A new text rule is one change in `lyrics.js`, immediately applied by the page, the tests and the CLI. Hand edits of
`data.js` are discouraged; `fix` re-normalizes the whole file.

## Alternatives

Rules in each consumer: drift. JSON data file: cannot be loaded from `file://` without a server.
