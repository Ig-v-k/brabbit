const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Catalogue = require('../tools/suggest-tracks/catalogue.js');
const Source = require('../tools/suggest-tracks/source.js');
const {pick, random, dailySeed} = require('../tools/suggest-tracks/pick.js');
const Notifiers = require('../tools/suggest-tracks/notifiers.js');
const LyricsLink = require('../tools/suggest-tracks/lyrics-link.js');
const {DEFAULTS, suggest, parseArgs, options} = require('../tools/suggest-tracks.js');

const group = (title, extra = {}) => ({id: `g-${title}`, title, 'primary-type': 'Album', 'secondary-types': [], 'first-release-date': '2001-02-03', ...extra});
const track = (title, extra = {}) => ({title, recording: {title, 'first-release-date': '2001-02-03', video: false, ...extra}});
const release = (...tracks) => ({media: [{tracks}]});

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'brabbit-suggest-'));

test('selectGroups keeps wanted primary types with only allowed secondary types', () => {
    const groups = [group('A'), group('B', {'secondary-types': ['Compilation']}), group('C', {'primary-type': 'Single'}), group('D', {'primary-type': 'EP'})];
    assert.deepEqual(Catalogue.selectGroups(groups).map(item => item.title), ['A', 'D']);
    assert.deepEqual(Catalogue.selectGroups(groups, {primaryTypes: ['Album'], secondaryTypes: ['Compilation']}).map(item => item.title), ['A', 'B']);
});

test('songKey ignores apostrophes, quotes, case and featured artists', () => {
    assert.equal(Catalogue.songKey('Searchin’'), Catalogue.songKey('searchin'));
    assert.equal(Catalogue.songKey('Some Song (feat. Other)'), 'some song');
});

test('groupSongs: union of releases, one entry per title, skits, live, edits and videos dropped', () => {
    const songs = Catalogue.groupSongs(group('Album One'), [
        release(track('First Song'), track('A Skit (Skit)'), track('Second Song (edited)')),
        release(track('First Song'), track('Bonus Song', {'first-release-date': '2000'}), track('Clip', {video: true}),
            track('First Song (live at Somewhere)'))
    ]);
    assert.deepEqual(songs, [
        {track: 'First Song', album: 'Album One', year: 2001},
        {track: 'Bonus Song', album: 'Album One', year: 2000}
    ]);
});

test('mergeSongs keeps the earliest year of a title; missingSongs compares by song key', () => {
    const merged = Catalogue.mergeSongs([[{track: 'Song', album: 'Later', year: 2005}], [{track: 'song', album: 'Earlier', year: 2001}, {track: 'Other', album: 'X', year: null}]]);
    assert.deepEqual(merged, [{track: 'song', album: 'Earlier', year: 2001}, {track: 'Other', album: 'X', year: null}]);
    assert.deepEqual(Catalogue.missingSongs(merged, [{track: 'Song (feat. Someone)'}]), [{track: 'Other', album: 'X', year: null}]);
});

test('pick: same seed same picks, no repeats, count capped; oldest and newest by year', () => {
    const songs = ['a', 'b', 'c', 'd', 'e', 'f'].map((name, i) => ({track: name, year: 2000 + i}));
    const first = pick(songs, {count: 3, seed: 'day'});
    assert.deepEqual(pick(songs, {count: 3, seed: 'day'}), first);
    assert.equal(new Set(first.map(song => song.track)).size, 3);
    assert.equal(pick(songs, {count: 10, seed: 'x'}).length, 6);
    assert.deepEqual(pick(songs, {count: 2, order: 'oldest'}).map(song => song.track), ['a', 'b']);
    assert.deepEqual(pick(songs, {count: 2, order: 'newest'}).map(song => song.track), ['f', 'e']);
    assert.throws(() => pick(songs, {order: 'best'}), /unknown order/);
    const next = random('seed');
    assert.ok([1, 2, 3].map(next).every(value => value >= 0 && value < 1));
    assert.equal(dailySeed(new Date(2026, 11, 4)), '2026-12-04');
});

test('notifiers: console text, XML-safe toast, encoded PowerShell, unknown names fail before sending', () => {
    const result = {suggestions: [{track: 'A & B', album: 'Album', year: 2001}, {track: 'C', album: 'D', year: null}], missing: 5, total: 9};
    assert.equal(Notifiers.text(result), 'brabbit: 5 of 9 catalogue songs are not in the data\nSuggested to add:\n  1. A & B — Album (2001)\n  2. C — D\n');
    assert.match(Notifiers.text({suggestions: [], missing: 0, total: 9}), /all 9 catalogue songs are in the data/);
    assert.equal(Notifiers.toastXml(result), '<toast><visual><binding template="ToastGeneric"><text>brabbit · 5/9 not added</text>'
        + '<text>1 │ A &amp; B · Album · 2001\n2 │ C · D</text></binding></visual></toast>');
    const long = Notifiers.toastLines({suggestions: [1, 2, 3, 4].map(i => ({track: `A Very Long Song Title Number ${i}`, album: 'Some Album', year: 2000}))});
    assert.equal(long.length, 3);
    assert.ok(long.every(line => [...line].length <= 40 && line.endsWith('… · 2000')), long.join('\n'));
    assert.equal(Notifiers.fit('short', 40), 'short');
    assert.equal(Notifiers.toastTitle({missing: 0, total: 9}), 'brabbit · all 9 added');
    const quoted = Notifiers.toastScript({suggestions: [{track: 'Drop ’Em \'n\' “Go”', album: 'A', year: 1}], missing: 1, total: 1});
    assert.doesNotMatch(quoted, /[’“]|Drop/);
    assert.match(Buffer.from(/FromBase64String\('([^']+)'\)/.exec(quoted)[1], 'base64').toString('utf8'), /Drop ’Em &apos;n&apos; “Go”/);
    const args = Notifiers.powershellArgs('Write-Host 1');
    assert.equal(Buffer.from(args.at(-1), 'base64').toString('utf16le'), 'Write-Host 1');
    const sent = [];
    const context = {write: chunk => sent.push(['write', chunk]), run: command => sent.push(['run', command])};
    Notifiers.notify(result, ['json', 'toast'], context);
    assert.deepEqual(sent.map(([kind]) => kind), ['write', 'run']);
    assert.equal(JSON.parse(sent[0][1]).missing, 5);
    assert.throws(() => Notifiers.notify(result, ['console', 'pager'], context), /unknown notifier pager/);
    assert.equal(sent.length, 2);
});

test('lyrics link: a toast click opens the lyrics template through a per-user protocol', () => {
    const result = {suggestions: [{track: 'A', album: 'B', year: 2001}], missing: 1, total: 2};
    const xml = Notifiers.toastXml(result, {launch: LyricsLink.uri()});
    assert.match(xml, /^<toast activationType="protocol" launch="brabbit-lyrics:">/);
    assert.match(xml, /<actions><action content="Open lyrics.txt" activationType="protocol" arguments="brabbit-lyrics:"\/><\/actions><\/toast>$/);
    assert.doesNotMatch(Notifiers.toastXml(result), /launch|actions/);
    const file = 'C:\\Music ’n’ Lyrics\\lyrics.txt';
    assert.equal(LyricsLink.openCommand(file), `explorer.exe "${file}"`);
    const script = Notifiers.toastScript(result, {lyrics: file});
    assert.match(script, /HKCU:\\Software\\Classes\\brabbit-lyrics/);
    assert.doesNotMatch(script, /’/);
    const encoded = [...script.matchAll(/FromBase64String\('([^']+)'\)/g)].map(match => Buffer.from(match[1], 'base64').toString('utf8'));
    assert.deepEqual(encoded, [LyricsLink.openCommand(file), xml]);
    assert.doesNotMatch(Notifiers.toastScript(result), /HKCU|launch/);
    const sent = [];
    Notifiers.notify(result, ['toast'], {run: (command, args) => sent.push(Buffer.from(args.at(-1), 'base64').toString('utf16le')), lyrics: file});
    assert.match(sent[0], /brabbit-lyrics/);
});

test('browseAll reads every page until the count is reached', async () => {
    const urls = [];
    const getPage = async url => {
        urls.push(url);
        return url.endsWith('offset=0') ? {'releases': Array(100).fill({}), 'release-count': 120} : {'releases': Array(20).fill({}), 'release-count': 120};
    };
    assert.equal((await Source.browseAll('https://x/release?a=1', 'releases', getPage, 0)).length, 120);
    assert.deepEqual(urls.map(url => url.split('&').slice(-1)[0]), ['offset=0', 'offset=100']);
});

test('fetchCatalogue: groups from MusicBrainz, songs of the selected groups merged', async () => {
    const getPage = async url => url.includes('/release-group?')
        ? {'release-groups': [group('Album One'), group('Live One', {'secondary-types': ['Live']})], 'release-group-count': 2}
        : {releases: [release(track('First Song'), track('Intro'))], 'release-count': 1};
    const catalogue = await Source.fetchCatalogue({...DEFAULTS, artist: 'artist-id'}, {getPage, delay: 0});
    assert.deepEqual(catalogue.songs, [{track: 'First Song', album: 'Album One', year: 2001}]);
    assert.equal(catalogue.options.artist, 'artist-id');
});

test('loadCatalogue: fresh cache reused, refetch rewrites it, stale cache used when MusicBrainz fails', async () => {
    const dir = tempDir();
    const opts = {...DEFAULTS, cache: path.join(dir, 'sub', 'catalogue.json')};
    const fetched = {fetched: new Date().toISOString(), options: Source.cacheKey(opts), songs: [{track: 'S', album: 'A', year: 2000}]};
    let calls = 0;
    const fetcher = async () => (calls++, fetched);
    assert.equal((await Source.loadCatalogue(opts, {fetcher})).source, 'musicbrainz');
    assert.equal((await Source.loadCatalogue(opts, {fetcher})).source, 'cache');
    assert.equal(calls, 1);
    assert.equal(Source.isFresh(fetched, {...opts, exclude: 'other'}), false);
    assert.equal(Source.isFresh(fetched, opts, Date.now() + 31 * 86400000), false);
    const failing = async () => { throw new Error('offline'); };
    const stale = await Source.loadCatalogue(opts, {refresh: true, fetcher: failing});
    assert.equal(stale.source, 'stale-cache');
    assert.match(stale.warning, /offline/);
    await assert.rejects(Source.loadCatalogue({...opts, cache: path.join(dir, 'none.json')}, {fetcher: failing}), /offline/);
});

test('suggest: catalogue minus data, picks and counts; --all lists every missing song', async () => {
    const dir = tempDir();
    const data = path.join(dir, 'data.js');
    fs.writeFileSync(data, 'const data = [{track: "Have", album: "A", date: "01.01.2000", text: "x"}];\nif (typeof module !== "undefined") module.exports = data;\n');
    const songs = ['Have', 'One', 'Two', 'Three', 'Four'].map((name, i) => ({track: name, album: 'A', year: 2000 + i}));
    const load = async () => ({songs, source: 'cache', fetched: 'then'});
    const result = await suggest({...DEFAULTS, data, count: 2, seed: 's'}, {load});
    assert.equal(result.missing, 4);
    assert.equal(result.total, 5);
    assert.equal(result.suggestions.length, 2);
    assert.ok(result.suggestions.every(song => song.track !== 'Have'));
    const all = await suggest({...DEFAULTS, data}, {all: true, load});
    assert.deepEqual(all.suggestions.map(song => song.track), ['One', 'Two', 'Three', 'Four']);
});

test('parseArgs and options: flags override the config file, bad values rejected', () => {
    const dir = tempDir();
    const config = path.join(dir, 'config.json');
    fs.writeFileSync(config, JSON.stringify({count: 5, notify: ['toast'], cache: 'cache.json'}));
    const opts = options(parseArgs(['--config', config, '--count', '2']));
    assert.equal(opts.count, 2);
    assert.deepEqual(opts.notify, ['toast']);
    assert.equal(opts.cache, path.join(dir, 'cache.json'));
    assert.equal(opts.lyrics, path.join(__dirname, '..', 'lyrics.txt'));
    fs.writeFileSync(config, JSON.stringify({lyrics: 'paste.txt'}));
    assert.equal(options({config}).lyrics, path.join(dir, 'paste.txt'));
    assert.deepEqual(parseArgs(['--notify', 'console, toast', '--refresh']), {notify: ['console', 'toast'], refresh: true});
    assert.throws(() => parseArgs(['--count', '0']), /positive integer/);
    assert.throws(() => parseArgs(['--count']), /needs a value/);
    assert.deepEqual(parseArgs(['toast', 'console,json']), {notify: ['toast', 'console', 'json']});
    assert.throws(() => parseArgs(['--wat']), /unknown argument/);
    assert.throws(() => parseArgs(['pager']), /unknown argument pager \(notifiers: console, json, toast\)/);
    assert.throws(() => options({config: path.join(dir, 'missing.json')}), /not found/);
});
