const test = require('node:test');
const assert = require('node:assert/strict');
const Lyrics = require('../public/js/lyrics.js');

test('normalize joins lines, drops blank lines, BOM, invisible chars and exotic spaces', () => {
    const raw = '\uFEFFFirst  line \r\n\r\n  sec\u200Bond\u00A0line\n\n\tthird\u2028fourth\n';
    assert.equal(Lyrics.normalize(raw), 'First line second line third fourth');
});

test('normalize keeps annotations and quotes by default, options change them', () => {
    const raw = '*[Guest]* Hello [Chorus]\n[*clap*] ‘cause “we” — *laughs* go';
    assert.equal(Lyrics.normalize(raw), raw.replace('\n', ' '));
    assert.equal(Lyrics.normalize(raw, {stripAnnotations: true}), 'Hello ‘cause “we” — go');
    assert.equal(Lyrics.normalize(raw, {stripAnnotations: true, straightQuotes: true, dashes: true}),
        'Hello \'cause "we" - go');
});

test('fixHomoglyphs replaces cyrillic look-alikes only', () => {
    assert.equal(Lyrics.fixHomoglyphs('hеllо wоrld'), 'hello world');
    assert.equal(Lyrics.normalize('hеllо', {fixHomoglyphs: true}), 'hello');
    assert.equal(Lyrics.fixHomoglyphs('ж'), 'ж');
});

test('textIssues separates errors from fixable warnings', () => {
    assert.deepEqual(Lyrics.textIssues('clean text'), []);
    const codes = text => Lyrics.textIssues(text).map(problem => `${problem.level}:${problem.code}`);
    assert.deepEqual(codes(''), ['error:empty']);
    assert.deepEqual(codes('hеllo\nx\u200B'), ['error:cyrillic', 'error:line-break', 'error:invisible']);
    assert.deepEqual(codes(' a  b\u00A0'), ['warning:space-char', 'warning:double-space', 'warning:edge-space']);
    assert.match(Lyrics.textIssues('hеllo')[0].message, /fixable/);
});

test('entryIssues checks fields, dates and duplicates', () => {
    const ok = {track: 'New', album: 'Album', date: '12.11.2004', text: 'ok'};
    assert.deepEqual(Lyrics.entryIssues(ok, ['Other']), []);
    const codes = (entry, existing) => Lyrics.entryIssues(entry, existing).map(problem => problem.code);
    assert.deepEqual(codes({...ok, date: '31.02.2004'}), ['date-impossible']);
    assert.deepEqual(codes({...ok, date: '2004-11-12'}), ['date-format']);
    assert.deepEqual(codes({...ok, date: '01.01.1900'}), ['date-range']);
    assert.deepEqual(codes({...ok, album: ''}), ['empty']);
    assert.deepEqual(codes(ok, [' new ']), ['duplicate']);
});

test('datasetIssues reports the second of duplicated tracks with its index', () => {
    const song = {track: 'A', album: 'B', date: '01.01.2000', text: 'x'};
    const issues = Lyrics.datasetIssues([song, {...song, track: 'a'}]);
    assert.deepEqual(issues.map(({index, code}) => [index, code]), [[1, 'duplicate']]);
});

test('makeEntry normalizes every field', () => {
    assert.deepEqual(Lyrics.makeEntry({track: ' T ', album: 'A\u00A0B', date: ' 01.01.2000 ', text: 'a\n\nb'}),
        {track: 'T', album: 'A B', date: '01.01.2000', text: 'a b'});
});

test('dataSource round-trips tricky text through the data.js format', () => {
    const songs = [{track: 'T "x"', album: 'A', date: '01.01.2000', text: 'say `hi` ${x} back\\slash'}];
    const module = {exports: {}};
    new Function('module', Lyrics.dataSource(songs))(module);
    assert.deepEqual(module.exports, songs);
});

test('dataSource reproduces the real data.js byte for byte', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const file = path.join(__dirname, '..', 'public', 'data.js');
    const source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    assert.equal(Lyrics.dataSource(require(file)), source);
});
