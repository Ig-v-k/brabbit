const test = require('node:test');
const assert = require('node:assert/strict');
const MusicBrainz = require('../tools/release-dates/musicbrainz.js');
const {verify, parseArgs} = require('../tools/release-dates.js');

const recording = (title, date, extra = {}) => ({
    id: `id-${title}-${date}`, title, 'first-release-date': date,
    'artist-credit': [{name: 'Eminem'}], disambiguation: '', ...extra
});

test('songTitle and titleKey ignore featured artists, case, quotes and punctuation', () => {
    assert.equal(MusicBrainz.songTitle('Song (feat. Someone & Other)'), 'Song');
    assert.equal(MusicBrainz.songTitle('Song [ft. X]'), 'Song');
    assert.equal(MusicBrainz.titleKey('Hailie’s Song!'), "hailie's song");
    assert.match(MusicBrainz.searchUrl('Song (feat. X)', 'Eminem'), /recording%3A%22Song%22%20AND%20artist%3A%22Eminem%22/);
});

test('dates convert between data and ISO formats; partial dates are not data dates', () => {
    assert.equal(MusicBrainz.toDataDate('2010-06-18'), '18.06.2010');
    assert.equal(MusicBrainz.toDataDate('2010'), null);
    assert.equal(MusicBrainz.toIsoDate('18.06.2010'), '2010-06-18');
});

test('firstRelease: earliest of same-title recordings by the artist, live and DJ-mix excluded', () => {
    const recordings = [
        recording('Song', '2010-06-18'),
        recording('Song', '2009-01-01', {disambiguation: 'live, 2009: Somewhere'}),
        recording('Song', '2008-01-01', {disambiguation: 'part of “Mix” DJ‐mix'}),
        recording('Song', '2007-01-01', {'artist-credit': [{name: 'Someone Else'}]}),
        recording('Song (Remix)', '2006-01-01'),
        recording('song', '2010-05-01')
    ];
    assert.deepEqual(MusicBrainz.firstRelease(recordings, 'Song (feat. X)', 'Eminem'),
        {date: '2010-05-01', recording: 'id-song-2010-05-01', candidates: 2});
    assert.equal(MusicBrainz.firstRelease([], 'Song', 'Eminem'), null);
});

test('compare: earliest evidence wins, partial and missing reported', () => {
    assert.equal(MusicBrainz.compare('18.06.2010', {date: '2010-06-18'}), 'match');
    assert.equal(MusicBrainz.compare('11.06.2011', {date: '2010-06-18'}), 'earlier');
    assert.equal(MusicBrainz.compare('29.04.2010', {date: '2010-05-01'}), 'later');
    assert.equal(MusicBrainz.compare('01.01.2002', {date: '2001'}), 'partial');
    assert.equal(MusicBrainz.compare('01.01.2002', null), 'not-found');
});

test('verify runs the lookup per song and returns verdicts (no network)', async () => {
    const songs = [{track: 'A', album: 'X', date: '11.06.2011'}, {track: 'B', album: 'X', date: '01.01.2000'}];
    const lookup = async title => (title === 'A' ? {date: '2010-06-18', recording: 'r', candidates: 1} : null);
    const results = await verify(songs, lookup, 0);
    assert.deepEqual(results.map(result => result.verdict), ['earlier', 'not-found']);
});

test('parseArgs', () => {
    assert.deepEqual(parseArgs(['--apply', '--track', 'A', '--track', 'B', '--json']), {tracks: ['A', 'B'], apply: true, json: true});
    assert.throws(() => parseArgs(['--nope']), /unknown argument/);
});
