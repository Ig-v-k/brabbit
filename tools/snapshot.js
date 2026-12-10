#!/usr/bin/env node
// Snapshot of every number the page can show, for the whole catalogue, each album and each track.
// Guards refactoring (numbers must stay identical) and shows the effect of data or methodology changes.
//   node tools/snapshot.js           compare with tests/snapshots/metrics.json (exit 1 on difference)
//   node tools/snapshot.js --write   rewrite the snapshot (commit it with the change that explains it)
// Token streams and rhyme groups are stored as hashes: the snapshot never contains lyrics.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Tokenizer = require('../public/js/core/tokenizer.js');
const Metrics = require('../public/js/core/metrics.js');
const Stats = require('../public/js/core/stats.js');
const SYLLABLES = require('../public/syllables.js');

const SNAPSHOT = path.join(__dirname, '..', 'tests', 'snapshots', 'metrics.json');

const hashOf = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

/** All selection-level numbers for a list of songs. */
function selectionMetrics(songs) {
    const words = Stats.wordsOf(songs);
    const syllables = Metrics.syllables(words, SYLLABLES.words);
    const characters = Metrics.characterCount(words);
    const pronouns = Metrics.pronounFocus(words);
    return {
        tracks: songs.length,
        total: Metrics.total(words),
        unique: Metrics.unique(words),
        uniqueRatio: Metrics.uniqueRatio(words),
        mattr: Metrics.MATTR(words),
        nwi: Metrics.NWI(words),
        repeatInterval: Metrics.repeatInterval(words),
        hapax: Metrics.hapax(words),
        syllables: {
            average: Metrics.averageOf(syllables),
            distribution: syllables,
            dictionaryCoverage: Metrics.syllableCoverage(words, SYLLABLES.words)
        },
        characters: {average: Metrics.averageOf(characters), distribution: characters},
        pos: Metrics.posCounts(words),
        lexicalDensity: Metrics.lexicalDensity(words),
        pronounFocus: pronouns,
        posCoverage: Metrics.posCoverage(words),
        topWords: Metrics.topWords(words, 3),
        topContentWords: Metrics.topWords(words, 5, true),
        evolution: Stats.evolution(songs),
        tokens: hashOf(words),
        rhymes: hashOf(Metrics.rhymes(words))
    };
}

/** The full snapshot object for a data set. */
function build(songs) {
    const albums = [...new Set(songs.map(song => song.album))].sort();
    return {
        all: selectionMetrics(songs),
        albums: Object.fromEntries(albums.map(album =>
            [album, selectionMetrics(songs.filter(song => song.album === album))])),
        tracks: Object.fromEntries(songs.map(song =>
            [song.track, {...Stats.trackStats(song), tokens: hashOf(Tokenizer.wordsOf(song.text))}]))
    };
}

const serialize = snapshot => `${JSON.stringify(snapshot, null, 2)}\n`;

/** Paths of values that differ: ["albums.Encore.mattr", ...]. */
function differences(expected, actual, prefix = '') {
    if (typeof expected !== 'object' || expected === null || typeof actual !== 'object' || actual === null) {
        return Object.is(expected, actual) ? [] : [prefix || '(root)'];
    }
    const keys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
    return [...keys].flatMap(key => differences(expected[key], actual[key], prefix ? `${prefix}.${key}` : key));
}

function main(argv) {
    const data = require('../public/data.js');
    const actual = JSON.parse(serialize(build(data)));
    if (argv.includes('--write')) {
        fs.mkdirSync(path.dirname(SNAPSHOT), {recursive: true});
        fs.writeFileSync(SNAPSHOT, serialize(actual));
        process.stdout.write(`snapshot written: ${path.relative(process.cwd(), SNAPSHOT)}\n`);
        return 0;
    }
    const expected = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
    const changed = differences(expected, actual);
    if (!changed.length) {
        process.stdout.write('snapshot ok\n');
        return 0;
    }
    process.stderr.write(`snapshot differs in ${changed.length} values:\n${changed.slice(0, 50).map(key => `  ${key}`).join('\n')}\n`);
    return 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {SNAPSHOT, build, serialize, differences, selectionMetrics};
