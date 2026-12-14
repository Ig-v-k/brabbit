// Catalogue of the artist's songs from MusicBrainz payloads, and which of them are not in the data. Pure, no network.

const {titleKey} = require('../release-dates/musicbrainz.js');

/** Titles that are not songs to add: skits, intros, interludes, instrumentals, a cappellas, remixes, edits, live takes. */
const DEFAULT_EXCLUDE = '\\bskit\\b|\\bintro\\b|\\boutro\\b|\\binterlude\\b|instrumental|a ?cappella|\\bremix\\b'
    + '|\\bedit(ed)?\\b|\\bclean\\b|\\blive\\b|\\bversion\\)|\\b(video|trailer|preview)\\b';

/** Version of the rules below: a cache built by other rules is not reused. */
const RULES_VERSION = 2;

/** Comparable song title: titleKey without apostrophes ("Searchin’" = "Searchin", "It's" = "Its"). */
function songKey(title) {
    return titleKey(title).replace(/'/g, '');
}

/**
 * Release groups worth reading: wanted primary type (Album, EP) and only allowed secondary types
 * (none by default, i.e. no compilations, live albums, DJ mixes, soundtracks).
 */
function selectGroups(groups, {primaryTypes = ['Album', 'EP'], secondaryTypes = []} = {}) {
    return groups.filter(group =>
        primaryTypes.includes(group['primary-type'])
        && (group['secondary-types'] || []).every(type => secondaryTypes.includes(type)));
}

/** "2010-06-18" | "2010" | "" -> 2010 | null */
function yearOf(isoDate) {
    const match = /^(\d{4})/.exec(isoDate || '');
    return match ? Number(match[1]) : null;
}

/**
 * Songs of one release group: union of the tracks of all its releases (deluxe editions add bonus tracks),
 * one entry per title, excluded titles and video tracks dropped. [{track, album, year}]
 */
function groupSongs(group, releases, exclude = DEFAULT_EXCLUDE) {
    const excluded = new RegExp(exclude, 'i');
    const songs = new Map();
    for (const release of releases) {
        for (const medium of release.media || []) {
            for (const item of medium.tracks || []) {
                const title = item.title || (item.recording && item.recording.title);
                const key = songKey(title || '');
                if (!key || excluded.test(title) || (item.recording && item.recording.video) || songs.has(key)) continue;
                const year = yearOf(item.recording && item.recording['first-release-date']) || yearOf(group['first-release-date']);
                songs.set(key, {track: title, album: group.title, year});
            }
        }
    }
    return [...songs.values()];
}

/** One entry per title across groups: the earliest year wins (a song re-released later keeps its first album). */
function mergeSongs(lists) {
    const songs = new Map();
    for (const song of lists.flat()) {
        const key = songKey(song.track);
        const known = songs.get(key);
        if (!known || (song.year && (!known.year || song.year < known.year))) songs.set(key, song);
    }
    return [...songs.values()];
}

/** Catalogue songs whose title is not among the data tracks. */
function missingSongs(catalogue, dataSongs) {
    const present = new Set(dataSongs.map(song => songKey(song.track)));
    return catalogue.filter(song => !present.has(songKey(song.track)));
}

module.exports = {DEFAULT_EXCLUDE, RULES_VERSION, songKey, selectGroups, yearOf, groupSongs, mergeSongs, missingSongs};
