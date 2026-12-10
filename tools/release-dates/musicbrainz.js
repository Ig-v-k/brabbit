// MusicBrainz recording search: query building and picking the first release of a song. Pure, no network.

const API = 'https://musicbrainz.org/ws/2/recording';
// Recordings that are not the song's own release: live takes and DJ-mix compilations.
const EXCLUDED = /\blive\b|dj[\s‐-]*mix/i;

/** Title without a featured-artist suffix: "Song (feat. X)" -> "Song". */
function songTitle(title) {
    return String(title).replace(/\s*[(\[](?:feat|ft|featuring)\.?\s[^)\]]*[)\]]\s*$/i, '').trim();
}

/** Comparable title: no featured artists, lower case, straight quotes, no punctuation, single spaces. */
function titleKey(title) {
    return songTitle(title).toLowerCase().replace(/[‘’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Search URL for a recording title by an artist. */
function searchUrl(title, artist, limit = 50) {
    const query = `recording:"${songTitle(title).replace(/"/g, '')}" AND artist:"${artist}"`;
    return `${API}?query=${encodeURIComponent(query)}&fmt=json&limit=${limit}`;
}

/** "2010-06-18" -> "18.06.2010"; partial dates ("2008", "2010-06") -> null. */
function toDataDate(isoDate) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
    return match ? `${match[3]}.${match[2]}.${match[1]}` : null;
}

/** "18.06.2010" -> "2010-06-18" (comparable as strings). */
function toIsoDate(dataDate) {
    const [day, month, year] = String(dataDate).split('.');
    return `${year}-${month}-${day}`;
}

/**
 * Earliest release of the song among search results: same title, credited to the artist, not live or DJ-mix.
 * Returns {date (ISO, may be partial), recording (MBID), candidates (count)} or null.
 */
function firstRelease(recordings, title, artist) {
    const key = titleKey(title);
    const candidates = recordings.filter(recording =>
        titleKey(recording.title) === key
        && recording['first-release-date']
        && !EXCLUDED.test(recording.disambiguation || '')
        && (recording['artist-credit'] || []).some(credit => titleKey(credit.name) === titleKey(artist)));
    if (!candidates.length) return null;
    const earliest = candidates.reduce((best, recording) =>
        recording['first-release-date'] < best['first-release-date'] ? recording : best);
    return {date: earliest['first-release-date'], recording: earliest.id, candidates: candidates.length};
}

/**
 * Verdict for one track: "match" (same day), "earlier" (MusicBrainz has an earlier full date: replace),
 * "later" (data is earlier: keep data), "partial" (MusicBrainz date without a day), "not-found".
 */
function compare(dataDate, release) {
    if (!release) return 'not-found';
    const full = toDataDate(release.date);
    if (!full) return 'partial';
    if (full === dataDate) return 'match';
    return toIsoDate(full) < toIsoDate(dataDate) ? 'earlier' : 'later';
}

module.exports = {API, songTitle, titleKey, searchUrl, toDataDate, toIsoDate, firstRelease, compare};
