#!/usr/bin/env node
// Suggests songs that are not in the data yet: the artist's catalogue (MusicBrainz, cached) minus public/data.js,
// a few picks, sent to notifiers (console, json, Windows toast). Independent of the page; usable as a Node API.
//   node tools/suggest-tracks.js                       3 suggestions in the console (picks change once a day)
//   node tools/suggest-tracks.js toast                 notifier names as words: npm run suggest toast console
//   --count N  --order random|oldest|newest  --seed TEXT  --all (every missing song)
//   --notify console,json,toast  --refresh (ignore the cache)  --max-age DAYS
//   --config PATH (default suggest-tracks.json in the repo root, optional)  --data PATH  --cache PATH
// Windows: schedule with tools/suggest-tracks/schedule.ps1 (daily or at logon); a click on the toast opens lyrics.txt.

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const brabbit = require('./brabbit.js');
const Catalogue = require('./suggest-tracks/catalogue.js');
const Source = require('./suggest-tracks/source.js');
const {pick, dailySeed} = require('./suggest-tracks/pick.js');
const Notifiers = require('./suggest-tracks/notifiers.js');

const ROOT = path.join(__dirname, '..');

const DEFAULTS = {
    artist: 'b95ce3ff-3d05-4e87-9e01-c97b66af13d4', // Eminem (MusicBrainz artist id)
    primaryTypes: ['Album', 'EP'],
    secondaryTypes: [],                             // e.g. ["Soundtrack", "Compilation"] to include those too
    exclude: Catalogue.DEFAULT_EXCLUDE,             // regular expression for titles that are not songs
    count: 3,
    order: 'random',
    notify: ['console'],
    maxAgeDays: 30,
    cache: path.join(ROOT, '.cache', 'catalogue.json'),
    data: undefined,                                // public/data.js
    lyrics: path.join(ROOT, 'lyrics.txt')           // opened by a click on the toast
};

/** Options: defaults <- config file <- arguments. Relative paths in a config file are relative to the file. */
function options(args) {
    const configFile = args.config || path.join(ROOT, 'suggest-tracks.json');
    let config = {};
    if (fs.existsSync(configFile)) {
        config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
        for (const key of ['cache', 'data', 'lyrics']) if (config[key]) config[key] = path.resolve(path.dirname(configFile), config[key]);
    } else if (args.config) {
        throw new Error(`config ${args.config} not found`);
    }
    const {config: _config, refresh: _refresh, all: _all, help: _help, ...overrides} = args;
    return {...DEFAULTS, ...config, ...overrides};
}

/**
 * Suggestions for the options: {suggestions, missing, total, catalogueSource, fetched, warning?}.
 * `load` (catalogue loader) injectable for tests and other systems.
 */
async function suggest(opts, {refresh = false, all = false, load = Source.loadCatalogue} = {}) {
    const catalogue = await load(opts, {refresh});
    const missing = Catalogue.missingSongs(catalogue.songs, brabbit.loadData(opts.data));
    const suggestions = all ? pick(missing, {count: missing.length, order: opts.order === 'random' ? 'oldest' : opts.order})
        : pick(missing, {count: opts.count, order: opts.order, seed: opts.seed || dailySeed()});
    const result = {suggestions, missing: missing.length, total: catalogue.songs.length, catalogueSource: catalogue.source, fetched: catalogue.fetched};
    if (catalogue.warning) result.warning = catalogue.warning;
    return result;
}

function parseArgs(argv) {
    const args = {};
    const value = i => {
        if (argv[i + 1] === undefined) throw new Error(`${argv[i]} needs a value`);
        return argv[i + 1];
    };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--refresh') args.refresh = true;
        else if (arg === '--all') args.all = true;
        else if (arg === 'help' || arg === '--help' || arg === '-h') args.help = true;
        else if (arg === '--count') args.count = Number(value(i++));
        else if (arg === '--max-age') args.maxAgeDays = Number(value(i++));
        else if (arg === '--notify') args.notify = value(i++).split(',').map(name => name.trim()).filter(Boolean);
        else if (arg === '--order') args.order = value(i++);
        else if (arg === '--seed') args.seed = value(i++);
        else if (arg === '--config') args.config = path.resolve(value(i++));
        else if (arg === '--data') args.data = path.resolve(value(i++));
        else if (arg === '--cache') args.cache = path.resolve(value(i++));
        else if (!arg.startsWith('-') && arg.split(',').every(name => Notifiers.NOTIFIERS[name])) {
            args.notify = [...(args.notify || []), ...arg.split(',')];
        } else throw new Error(`unknown argument ${arg} (notifiers: ${Object.keys(Notifiers.NOTIFIERS).join(', ')})`);
    }
    if (args.count !== undefined && !(Number.isInteger(args.count) && args.count > 0)) throw new Error('--count must be a positive integer');
    return args;
}

const context = {
    write: chunk => process.stdout.write(chunk),
    run: (command, commandArgs) => {
        try {
            execFileSync(command, commandArgs, {stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
        } catch (error) {
            throw new Error(`${command} failed (exit ${error.status}): ${String(error.stderr || error.message).replace(/<[^>]*>|_x000D__x000A_/g, ' ').trim().slice(0, 300)}`);
        }
    }
};

async function main(argv) {
    const args = parseArgs(argv);
    if (args.help) {
        process.stdout.write(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 9).map(line => line.replace(/^\/\/ ?/, '')).join('\n') + '\n');
        return 0;
    }
    const opts = options(args);
    const result = await suggest(opts, {refresh: args.refresh, all: args.all});
    Notifiers.notify(result, opts.notify, {...context, lyrics: opts.lyrics});
    return 0;
}

if (require.main === module) {
    main(process.argv.slice(2)).then(code => (process.exitCode = code), error => {
        process.stderr.write(`error: ${error.message}\n`);
        process.exitCode = 1;
    });
}

module.exports = {DEFAULTS, options, suggest, parseArgs};
