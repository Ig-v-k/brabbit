const test = require('node:test');
const assert = require('node:assert/strict');
const Format = require('../public/js/ui/format.js');
const MetricTiles = require('../public/js/ui/metric-tiles.js');
const Summary = require('../public/js/ui/summary.js');
const TracksTable = require('../public/js/ui/tracks-table.js');
const WordsPanel = require('../public/js/ui/words-panel.js');
const AlbumSelect = require('../public/js/ui/album-select.js');

const SONGS = [
    {track: 'Rich', album: 'Second', date: '01.01.2010', text: 'alpha beta gamma delta I you'},
    {track: 'Poor', album: 'First', date: '01.01.2000', text: 'alpha alpha alpha alpha I I'}
];

test('Format: number, percent, ranked, distribution, plural', () => {
    assert.equal(Format.number(1234.5, 1), '1,234.5');
    assert.equal(Format.percent(0.1234, 2), '12.34%');
    assert.equal(Format.ranked([['a', 2]]), '"a": 2 times');
    assert.equal(Format.distribution({1: 99, 2: 1, 3: 0}), '1: 99.0%, 2: 1.0%');
    assert.equal(Format.plural(1, 'track'), '1 track');
    assert.equal(Format.plural(2, 'track'), '2 tracks');
});

test('MetricTiles.texts covers every tile with readable text', () => {
    const texts = MetricTiles.texts(SONGS);
    assert.equal(Object.keys(texts).length, 15);
    assert.equal(texts['total-val'], '12 words');
    assert.equal(texts['unique-val'], '6 words');
    assert.equal(texts['pronoun-val'], '"I" 3 vs "you" 1, ratio 3.00×');
    assert.match(texts['evolution-val'], /^increased \(\+/);
    assert.match(texts['pos-val'], /The dictionary recognizes \d+\.\d% of words$/);
    assert.equal(MetricTiles.texts([{...SONGS[1], text: 'I me'}])['pronoun-val'], '"I" 2 vs "you" 0, only "I"');
    assert.equal(MetricTiles.texts([{...SONGS[1], text: 'cat dog'}])['pronoun-val'], '"I" 0 vs "you" 0, no "I" or "you"');
    for (const [id, text] of Object.entries(texts)) assert.doesNotMatch(text, /NaN|undefined/, id);
});

test('Summary.text names the richest and the most repetitive track', () => {
    const text = Summary.text(SONGS);
    assert.match(text, /^2 tracks, 12 words\./);
    assert.match(text, /Richest vocabulary: "Rich" .* most repetitive: "Poor"/);
    assert.doesNotMatch(Summary.text([SONGS[0]]), /Richest/);
    assert.match(text, /Small selection \(12 words\)/);
});

test('TracksTable: rows, sorting and next sort state', () => {
    const rows = TracksTable.rows(SONGS);
    assert.deepEqual(TracksTable.sorted(rows, 'mattr', true).map(row => row.track), ['Rich', 'Poor']);
    assert.deepEqual(TracksTable.sorted(rows, 'track', false).map(row => row.track), ['Poor', 'Rich']);
    assert.deepEqual(TracksTable.nextState({key: 'mattr', descending: true}, 'mattr', rows[0]), {key: 'mattr', descending: false});
    assert.deepEqual(TracksTable.nextState({key: 'mattr', descending: true}, 'track', rows[0]), {key: 'track', descending: false});
    assert.deepEqual(TracksTable.nextState({key: 'track', descending: false}, 'total', rows[0]), {key: 'total', descending: true});
});

test('WordsPanel: track list and mixed words', () => {
    assert.deepEqual(WordsPanel.trackList(SONGS), ['Tracks (2): ', 'Rich • Poor']);
    assert.equal(WordsPanel.mixed('One two three', () => 0), 'two three one');
});

test('AlbumSelect.options: oldest album first with track counts', () => {
    assert.deepEqual(AlbumSelect.options(SONGS), [
        {label: 'First (2000, 1 track)', value: 'First'},
        {label: 'Second (2010, 1 track)', value: 'Second'}
    ]);
});
