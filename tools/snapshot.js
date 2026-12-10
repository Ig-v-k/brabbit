#!/usr/bin/env node
// Snapshot of every number the page can show, for the whole catalogue, each album and each track.
// Guards refactoring (numbers must stay identical) and shows the effect of data or methodology changes.
//   node tools/snapshot.js           compare with tests/snapshots/metrics.json (exit 1 on difference)
//   node tools/snapshot.js --write   rewrite the snapshot (commit it with the change that explains it)
// Token streams and rhyme groups are stored as hashes: the snapshot never contains lyrics.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const core = require('../public/js/utils.js');

const SNAPSHOT = path.join(__dirname, '..', 'tests', 'snapshots', 'metrics.json');

const hashOf = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

function tagCounts(tags) {
    const result = {};
    for (const {tag} of tags) result[tag] = (result[tag] || 0) + 1;
    return result;
}

/** All selection-level numbers for a list of songs. */
function selectionMetrics(songs) {
    const words = core.textOf(core.arrayOf(songs, 'text'));
    const syllables = core.syllables(words);
    const characters = core.characterCount(words);
    const pronouns = core.pronounFocus(words);
    return {
        tracks: songs.length,
        total: core.total(words),
        unique: core.unique(words),
        uniqueRatio: core.uniqueRatio(words),
        mattr: core.MATTR(words),
        nwi: core.NWI(words),
        repeatInterval: core.repeatInterval(words),
        hapax: core.hapax(words),
        syllables: {average: core.averageOf(syllables), distribution: syllables},
        characters: {average: core.averageOf(characters), distribution: characters},
        pos: tagCounts(core.pos(words)),
        lexicalDensity: core.lexicalDensity(words),
        pronounFocus: {...pronouns, ratio: Number.isFinite(pronouns.ratio) ? pronouns.ratio : String(pronouns.ratio)},
        topWords: core.topWords(words, 3),
        topContentWords: core.topWords(words, 5, true),
        evolution: core.evolution(songs),
        tokens: hashOf(core.wordsOf(words)),
        rhymes: hashOf(core.rhymes(core.wordsOf(words)))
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
            [song.track, {...core.trackStats(song), tokens: hashOf(core.wordsOf(song.text))}]))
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
