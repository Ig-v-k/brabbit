const test = require('node:test');
const assert = require('node:assert/strict');
const Tokenizer = require('../public/js/core/tokenizer.js');
const Metrics = require('../public/js/core/metrics.js');
const Stats = require('../public/js/core/stats.js');
const Collections = require('../public/js/core/collections.js');

const Annotations = require('../public/js/core/annotations.js');

const words = text => Tokenizer.wordsOf(text);

test('Annotations: find and strip non-sung marks', () => {
    const text = 'a [Intro] b *[Guest]* c [*clap*] d *laughs* e';
    assert.deepEqual(Annotations.find(text), ['[Intro]', '*[Guest]*', '[*clap*]', '*laughs*']);
    assert.equal(Annotations.strip(text).replace(/\s+/g, ' '), 'a b c d e');
    assert.deepEqual(Annotations.find('no marks (background) here'), []);
});

test('wordsOf normalizes lyrics', () => {
    assert.deepEqual(Tokenizer.wordsOf("L-l-l-let My-my-myself It-it’s"), ['let', 'myself', "it's"]);
    assert.deepEqual(Tokenizer.wordsOf("Déjà vu, space-bound"), ['deja', 'vu', 'space', 'bound']);
    assert.deepEqual(Tokenizer.wordsOf("2Pac 24/7 '73 ok"), ['ok']);
    assert.deepEqual(Tokenizer.wordsOf("'Cause I'm lookin' — clack"), ['cause', "i'm", 'lookin', 'clack']);
    assert.deepEqual(Tokenizer.wordsOf("don't its it's"), ["don't", 'its', "it's"]);
    assert.deepEqual(Tokenizer.wordsOf("   "), []);
    assert.deepEqual(Tokenizer.wordsOf('Bye-bye ooh-ooh-ooh win-win'), ['bye', 'bye', 'ooh', 'ooh', 'ooh', 'win', 'win']);
    assert.deepEqual(Tokenizer.wordsOf('b-b-b-baby m-m-mine'), ['baby', 'mine']);
    assert.deepEqual(Tokenizer.wordsOf('go [*slurp*] on *[Guest]* now [Chorus] *laughs* end'), ['go', 'on', 'now', 'end']);
});

test('counts, total, unique', () => {
    const text = 'I am, I am. You are';
    assert.deepEqual(Metrics.counts(words(text)), {i: 2, am: 2, you: 1, are: 1});
    assert.equal(Metrics.total(words(text)), 6);
    assert.equal(Metrics.unique(words(text)), 4);
});

test('uniqueRatio is a fraction 0..1', () => {
    assert.equal(Metrics.uniqueRatio(words('a b a b')), 0.5);
    assert.equal(Metrics.uniqueRatio(words('')), 0);
});

test('NWI is total / unique', () => {
    assert.equal(Metrics.NWI(words('a b a b c c')), 2);
    assert.equal(Metrics.NWI(words('')), 0);
});

test('repeatInterval averages gaps between repeats', () => {
    // a(0) b(1) a(2) b(3) -> gaps 2 and 2
    assert.equal(Metrics.repeatInterval(words('a b a b')), 2);
    assert.equal(Metrics.repeatInterval(words('a b c')), 0);
});

test('MATTR equals TTR for short text and is length independent', () => {
    assert.equal(Metrics.MATTR(words('a b a b'), 100), 0.5);
    assert.equal(Metrics.MATTR(words('a b c a b c'), 3), 1);
    assert.equal(Metrics.MATTR(words('a a a a'), 2), 0.5);
    const short = 'one two three four five six seven eight nine ten '.repeat(20);
    const long = short.repeat(10);
    assert.equal(Metrics.MATTR(words(short), 10), Metrics.MATTR(words(long), 10));
    assert.ok(Metrics.uniqueRatio(words(long)) < Metrics.uniqueRatio(words(short)));
});

test('hapax counts words used once', () => {
    assert.deepEqual(Metrics.hapax(words('a a b c')), {count: 2, share: 2 / 3});
});

test('syllablesOf', () => {
    assert.equal(Metrics.syllablesOf('the'), 1);
    assert.equal(Metrics.syllablesOf('make'), 1);
    assert.equal(Metrics.syllablesOf('table'), 2);
    assert.equal(Metrics.syllablesOf('eminem'), 3);
    assert.equal(Metrics.syllablesOf('discombobulated'), 6);
    assert.equal(Metrics.syllablesOf('hmm'), 1);
});

test('characterCount ignores apostrophes', () => {
    assert.deepEqual(Metrics.characterCount(words("don't go")), {2: 1, 4: 1});
});

test('averageOf distribution', () => {
    assert.equal(Metrics.averageOf({1: 3, 3: 1}), 1.5);
    assert.equal(Metrics.averageOf({}), 0);
});

test('pos tags with "other" fallback', () => {
    const tags = Metrics.pos(words('the rabbit and I go')).map(t => t.tag);
    assert.deepEqual(tags, ['article', 'other', 'conjunction', 'pronoun', 'verb']);
});

test('lexicalDensity and pronounFocus', () => {
    assert.equal(Metrics.lexicalDensity(words('the rabbit and the hat')), 0.4);
    assert.deepEqual(Metrics.pronounFocus(words("I'm me you")), {i: 2, you: 1, ratio: 2});
    assert.equal(Metrics.pronounFocus(words('me')).ratio, null);
    assert.equal(Metrics.posCoverage(words('the rabbit and the hat')), 0.6);
    assert.equal(Metrics.posCoverage([]), 0);
});

test('topWords', () => {
    assert.deepEqual(Metrics.topWords(words('the cat the cat the dog'), 2), [['the', 3], ['cat', 2]]);
    assert.deepEqual(Metrics.topWords(words('the cat the cat the dog'), 1, true), [['cat', 2]]);
});

test('yearOf', () => {
    assert.equal(Stats.yearOf('26.05.2002'), 2002);
    assert.ok(Number.isNaN(Stats.yearOf('2002')));
});

test('linearRegression', () => {
    const {slope, intercept, r} = Stats.linearRegression([{x: 0, y: 1}, {x: 1, y: 3}, {x: 2, y: 5}]);
    assert.equal(slope, 2);
    assert.equal(intercept, 1);
    assert.equal(r, 1);
});

test('evolution detects trend direction and single year', () => {
    const poor = 'a a a a a a a a';
    const rich = 'a b c d e f g h';
    const up = Stats.evolution([{date: '01.01.2000', text: poor}, {date: '01.01.2010', text: rich}]);
    assert.equal(up.trend, 'increased');
    const down = Stats.evolution([{date: '01.01.2000', text: rich}, {date: '01.01.2010', text: poor}]);
    assert.equal(down.trend, 'decreased');
    const flat = Stats.evolution([{date: '01.01.2000', text: rich}, {date: '01.01.2010', text: rich}]);
    assert.equal(flat.trend, 'stable');
    const one = Stats.evolution([{date: '01.01.2000', text: rich}, {date: '05.05.2000', text: poor}]);
    assert.equal(one.trend, 'n/a');
});

test('shuffle keeps the same values and does not mutate the input', () => {
    const values = ['one', 'two', 'three', 'four', 'five'];
    const shuffled = Collections.shuffle(values, () => 0);
    assert.deepEqual([...shuffled].sort(), [...values].sort());
    assert.deepEqual(shuffled, ['two', 'three', 'four', 'five', 'one']);
    assert.deepEqual(values, ['one', 'two', 'three', 'four', 'five']);
});

test('pluck, tally, sortBy', () => {
    assert.deepEqual(Collections.pluck([{a: 1}, {a: 2}], 'a'), [1, 2]);
    assert.deepEqual(Collections.tally(['a', 'b', 'a']), {a: 2, b: 1});
    assert.deepEqual(Collections.sortBy([['a', 1], ['b', 3]], 'desc'), [['b', 3], ['a', 1]]);
});

test('posCounts, rhymes', () => {
    assert.deepEqual(Metrics.posCounts(words('the rabbit and the hat')), {article: 2, other: 2, conjunction: 1});
    assert.deepEqual(Metrics.rhymes(['cat', 'hat', 'dog']), {at: ['cat', 'hat'], og: ['dog']});
});

test('selections: textOf, wordsOf, byAlbum, albums', () => {
    const songs = [
        {track: 'A', album: 'Later', date: '01.01.2010', text: 'one two'},
        {track: 'B', album: 'First', date: '01.01.2000', text: 'three'},
        {track: 'C', album: 'Later', date: '01.01.2011', text: 'four'}
    ];
    assert.equal(Stats.textOf(songs), 'one two three four');
    assert.deepEqual(Stats.wordsOf(songs), ['one', 'two', 'three', 'four']);
    assert.deepEqual(Stats.byAlbum(songs, 'Later').map(song => song.track), ['A', 'C']);
    assert.equal(Stats.byAlbum(songs, ''), songs);
    assert.deepEqual(Stats.albums(songs), [{album: 'First', year: 2000, tracks: 1}, {album: 'Later', year: 2010, tracks: 2}]);
});

test('rhymePatterns counts repeated endings per song', () => {
    assert.deepEqual(Stats.rhymePatterns([{text: 'cat hat dog'}]), {atat: 1});
});
