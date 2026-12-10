#!/usr/bin/env node
// Lyrics tool for Node: file operations on public/data.js on top of public/js/lyrics.js, plus a CLI.
// Usable from code (require('.../tools/brabbit.js')) and from a console anywhere (see `brabbit help`).

const fs = require('node:fs');
const path = require('node:path');
const Lyrics = require('../public/js/lyrics.js');

const DEFAULT_DATA = path.join(__dirname, '..', 'public', 'data.js');

const dataPath = file => path.resolve(file || process.env.BRABBIT_DATA || DEFAULT_DATA);

/** Reads data.js without the require cache (the file may change between calls). */
function loadData(file) {
    const source = fs.readFileSync(dataPath(file), 'utf8');
    const module = {exports: {}};
    new Function('module', source)(module);
    if (!Array.isArray(module.exports)) throw new Error(`${dataPath(file)} does not export a data array`);
    return module.exports;
}

function saveData(songs, file) {
    fs.writeFileSync(dataPath(file), Lyrics.dataSource(songs));
}

class LyricsError extends Error {
    constructor(message, issues = []) {
        super(message);
        this.issues = issues;
    }
}

function assertValid(issues, what) {
    const errors = Lyrics.errorsOf(issues);
    if (errors.length) throw new LyricsError(`${what}: ${errors.map(problem => problem.message).join('; ')}`, errors);
}

/**
 * Adds a track. options: {file, dryRun, position (index, default end), ...normalize options}.
 * Returns {entry, issues, songs}; throws LyricsError on errors, nothing is written then.
 */
function addTrack(input, options = {}) {
    const songs = loadData(options.file);
    const entry = Lyrics.makeEntry(input, options);
    const issues = Lyrics.entryIssues(entry, songs.map(song => song.track));
    assertValid(issues, `cannot add "${entry.track}"`);
    const position = options.position ?? songs.length;
    songs.splice(position, 0, entry);
    if (!options.dryRun) saveData(songs, options.file);
    return {entry, issues, songs};
}

/** Replaces fields of an existing track (only the given ones: text, album, date, newTrack). */
function updateTrack(track, changes, options = {}) {
    const songs = loadData(options.file);
    const index = Lyrics.findIndex(songs, track);
    if (index < 0) throw new LyricsError(`track "${track}" not found`);
    const current = songs[index];
    const entry = Lyrics.makeEntry({
        track: changes.newTrack ?? current.track,
        album: changes.album ?? current.album,
        date: changes.date ?? current.date,
        text: changes.text ?? current.text
    }, options);
    const others = songs.filter((song, i) => i !== index).map(song => song.track);
    const issues = Lyrics.entryIssues(entry, others);
    assertValid(issues, `cannot update "${track}"`);
    songs[index] = entry;
    if (!options.dryRun) saveData(songs, options.file);
    return {entry, previous: current, issues, songs};
}

function removeTrack(track, options = {}) {
    const songs = loadData(options.file);
    const index = Lyrics.findIndex(songs, track);
    if (index < 0) throw new LyricsError(`track "${track}" not found`);
    const [removed] = songs.splice(index, 1);
    if (!options.dryRun) saveData(songs, options.file);
    return {removed, songs};
}

/** Normalizes every text in data.js. Returns names of the changed tracks. */
function fixData(options = {}) {
    const songs = loadData(options.file);
    const changed = [];
    const fixed = songs.map(song => {
        const entry = Lyrics.makeEntry(song, options);
        if (FIELDS_DIFFER(song, entry)) changed.push(song.track);
        return entry;
    });
    if (changed.length && !options.dryRun) saveData(fixed, options.file);
    return {changed, songs: fixed};
}

const FIELDS_DIFFER = (a, b) => Lyrics.FIELDS.some(key => a[key] !== b[key]);

function checkData(options = {}) {
    return Lyrics.datasetIssues(loadData(options.file));
}

// ---------------------------------------------------------------- CLI

const HELP = `brabbit - lyrics tool for public/data.js

Usage: brabbit <command> [options]

Commands:
  format [FILE]           print normalized text (FILE or stdin) to stdout
  check  [FILE]           check a text (FILE or stdin); without input, with --all: check the whole data.js
  add                     add a track: --track --album --date, text from --text, --file or stdin
  update                  change a track: --track NAME and any of --text/--file/--album/--date/--rename
  remove                  remove a track: --track NAME
  fix                     normalize all texts in data.js
  list                    list tracks (filter: --album)
  show                    print one track: --track NAME
  help                    this help

Options:
  --data PATH             data.js to work on (default: env BRABBIT_DATA or the project's public/data.js)
  --text TEXT             text as an argument instead of a file or stdin
  --file PATH             text from a file ("-" = stdin)
  --position N            add at index N (default: end)
  --strip-annotations     remove [Chorus], *[Dr Dre]*, *laughs*
  --fix-homoglyphs        cyrillic look-alike letters -> latin
  --straight-quotes       curly quotes -> straight
  --dashes                em/en dashes -> "-"
  --dry-run               show the result, write nothing
  --json                  machine-readable output

Without --file/--text the text is read from stdin: paste it, then Ctrl+Z Enter (Windows) or Ctrl+D.
Lines starting with "#" in a file or stdin are comments. lyrics.txt in the project is a ready template.
Exit codes: 0 ok, 1 errors found or operation refused, 2 bad usage.`;

const FLAGS = {
    'strip-annotations': 'stripAnnotations', 'fix-homoglyphs': 'fixHomoglyphs', 'straight-quotes': 'straightQuotes',
    'dashes': 'dashes', 'dry-run': 'dryRun', 'json': 'json', 'all': 'all', 'help': 'help'
};
const VALUES = {
    'data': 'file', 'text': 'text', 'file': 'input', 'track': 'track', 'album': 'album', 'date': 'date',
    'rename': 'newTrack', 'position': 'position'
};

function parseArgs(argv) {
    const args = {positional: []};
    for (let i = 0; i < argv.length; i++) {
        const raw = argv[i];
        if (!raw.startsWith('--')) {
            args.positional.push(raw);
            continue;
        }
        const [name, inline] = raw.slice(2).split(/=(.*)/s);
        if (name in FLAGS) {
            args[FLAGS[name]] = true;
        } else if (name in VALUES) {
            const value = inline ?? argv[++i];
            if (value === undefined) throw new UsageError(`--${name} needs a value`);
            args[VALUES[name]] = value;
        } else {
            throw new UsageError(`unknown option --${name}`);
        }
    }
    if (args.position !== undefined) {
        args.position = Number(args.position);
        if (!Number.isInteger(args.position) || args.position < 0) throw new UsageError('--position must be >= 0');
    }
    return args;
}

class UsageError extends Error {}

// Lines starting with "#" in a file or stdin are comments (see lyrics.txt), --text is taken as is.
const withoutComments = text => text.split(/\r?\n/).filter(line => !line.trimStart().startsWith('#')).join('\n');

function readInput(args, positionalFile, io) {
    if (args.text !== undefined) return args.text;
    const source = args.input ?? positionalFile;
    if (source && source !== '-') return withoutComments(fs.readFileSync(path.resolve(source), 'utf8'));
    if (io.stdin.isTTY) io.stderr.write('Paste the text, then Ctrl+Z Enter (Windows) or Ctrl+D:\n');
    return withoutComments(fs.readFileSync(io.stdin.fd ?? 0, 'utf8'));
}

function hasInput(args, positionalFile, io) {
    return args.text !== undefined || args.input !== undefined || positionalFile !== undefined || !io.stdin.isTTY;
}

function requireOptions(args, ...names) {
    const missing = names.filter(name => !args[name]);
    if (missing.length) throw new UsageError(`missing ${missing.map(name => `--${name}`).join(', ')}`);
}

function printIssues(issues, io, prefix = '') {
    for (const problem of issues) {
        const where = problem.track !== undefined ? `${problem.track}: ` : '';
        io.stderr.write(`${prefix}${problem.level}: ${where}${problem.message}\n`);
    }
}

function describe(entry) {
    const {words} = Lyrics.summary(entry.text);
    return `"${entry.track}" (${entry.album}, ${entry.date}), ${words} words`;
}

/** Runs the CLI; returns the exit code. io lets tests and callers capture output. */
function run(argv, io = {stdin: process.stdin, stdout: process.stdout, stderr: process.stderr}) {
    const out = text => io.stdout.write(`${text}\n`);
    try {
        const args = parseArgs(argv);
        const [command = 'help', positionalFile] = args.positional;
        if (args.help || command === 'help') {
            out(HELP);
            return 0;
        }
        const json = value => out(JSON.stringify(value, null, 2));

        switch (command) {
            case 'format': {
                const text = Lyrics.normalize(readInput(args, positionalFile, io), args);
                args.json ? json({text, ...Lyrics.summary(text), issues: Lyrics.textIssues(text)}) : out(text);
                return 0;
            }
            case 'check': {
                const checkAll = args.all || !hasInput(args, positionalFile, io);
                const issues = checkAll
                    ? checkData(args)
                    : Lyrics.textIssues(readInput(args, positionalFile, io));
                if (args.json) json(issues);
                else if (issues.length) printIssues(issues, io);
                else out(checkAll ? `data.js ok (${loadData(args.file).length} tracks)` : 'text ok');
                return Lyrics.errorsOf(issues).length ? 1 : 0;
            }
            case 'add': {
                requireOptions(args, 'track', 'album', 'date');
                const text = readInput(args, positionalFile, io);
                const {entry, issues} = addTrack({...args, text}, args);
                printIssues(issues, io);
                if (args.json) json(entry);
                else out(args.dryRun ? Lyrics.entrySource(entry) : `added ${describe(entry)}`);
                return 0;
            }
            case 'update': {
                requireOptions(args, 'track');
                const changes = {album: args.album, date: args.date, newTrack: args.newTrack};
                if (args.text !== undefined || args.input !== undefined || positionalFile !== undefined) {
                    changes.text = readInput(args, positionalFile, io);
                }
                const {entry, issues} = updateTrack(args.track, changes, args);
                printIssues(issues, io);
                if (args.json) json(entry);
                else out(args.dryRun ? Lyrics.entrySource(entry) : `updated ${describe(entry)}`);
                return 0;
            }
            case 'remove': {
                requireOptions(args, 'track');
                const {removed} = removeTrack(args.track, args);
                args.json ? json(removed) : out(`${args.dryRun ? 'would remove' : 'removed'} ${describe(removed)}`);
                return 0;
            }
            case 'fix': {
                const {changed} = fixData(args);
                if (args.json) json(changed);
                else if (!changed.length) out('nothing to fix');
                else out(`${args.dryRun ? 'would fix' : 'fixed'} ${changed.length}: ${changed.join(', ')}`);
                return 0;
            }
            case 'list': {
                const songs = loadData(args.file)
                    .filter(song => !args.album || song.album.toLowerCase() === args.album.toLowerCase());
                if (args.json) json(songs.map(({track, album, date, text}) => ({track, album, date, ...Lyrics.summary(text)})));
                else songs.forEach(song => out(`${song.track} | ${song.album} | ${song.date} | ${Lyrics.summary(song.text).words} words`));
                return 0;
            }
            case 'show': {
                requireOptions(args, 'track');
                const songs = loadData(args.file);
                const song = songs[Lyrics.findIndex(songs, args.track)];
                if (!song) throw new LyricsError(`track "${args.track}" not found`);
                args.json ? json(song) : out(song.text);
                return 0;
            }
            default:
                throw new UsageError(`unknown command "${command}", see: brabbit help`);
        }
    } catch (error) {
        io.stderr.write(`error: ${error.message}\n`);
        return error instanceof UsageError ? 2 : 1;
    }
}

if (require.main === module) {
    process.exitCode = run(process.argv.slice(2));
}

module.exports = {
    Lyrics, LyricsError, DEFAULT_DATA,
    loadData, saveData, addTrack, updateTrack, removeTrack, fixData, checkData, run
};
