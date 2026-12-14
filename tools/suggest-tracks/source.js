// Catalogue source: MusicBrainz browse API (release groups -> releases with tracks) behind a local JSON cache.
// Network and files live here; the rules are in catalogue.js. MusicBrainz asks for at most one request per second.

const fs = require('node:fs');
const path = require('node:path');
const Catalogue = require('./catalogue.js');

const API = 'https://musicbrainz.org/ws/2';
const USER_AGENT = 'lyrics-stats-tool/1.0';
const DELAY_MS = 1100;
const PAGE = 100;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** GET JSON with retries on 503 (rate limit). */
async function getJson(url, attempts = 5) {
    let response;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        response = await fetch(url, {headers: {'User-Agent': USER_AGENT, Accept: 'application/json'}});
        if (response.status !== 503 || attempt === attempts) break;
        await sleep(DELAY_MS * 2 ** attempt);
    }
    if (!response.ok) throw new Error(`MusicBrainz HTTP ${response.status} for ${url}`);
    return response.json();
}

/** All pages of a browse request: `list` is the array field ("release-groups", "releases"). */
async function browseAll(url, list, getPage, delay) {
    const items = [];
    for (let offset = 0; ; offset += PAGE) {
        if (offset) await sleep(delay);
        const body = await getPage(`${url}&limit=${PAGE}&offset=${offset}`);
        items.push(...(body[list] || []));
        if (items.length >= (body[`${list.replace(/s$/, '')}-count`] || 0) || !(body[list] || []).length) return items;
    }
}

/** Fresh catalogue {fetched, options, songs} from MusicBrainz; `getPage` injectable for tests. */
async function fetchCatalogue(options, {getPage = getJson, delay = DELAY_MS} = {}) {
    const types = options.primaryTypes.map(type => type.toLowerCase()).join('|');
    const groupsUrl = `${API}/release-group?artist=${options.artist}&type=${encodeURIComponent(types)}`
        + '&release-group-status=website-default&fmt=json';
    const groups = Catalogue.selectGroups(await browseAll(groupsUrl, 'release-groups', getPage, delay), options);
    const lists = [];
    for (const group of groups) {
        await sleep(delay);
        const releasesUrl = `${API}/release?release-group=${group.id}&status=official&inc=recordings&fmt=json`;
        lists.push(Catalogue.groupSongs(group, await browseAll(releasesUrl, 'releases', getPage, delay), options.exclude));
    }
    return {fetched: new Date().toISOString(), options: cacheKey(options), songs: Catalogue.mergeSongs(lists)};
}

/** The options that shape the catalogue: a cache made with other options is not reused. */
function cacheKey({artist, primaryTypes, secondaryTypes, exclude}) {
    return {rules: Catalogue.RULES_VERSION, artist, primaryTypes, secondaryTypes, exclude};
}

function readCache(file) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
}

/** A cache is usable when made with the same options and younger than maxAgeDays. */
function isFresh(cache, options, now = Date.now()) {
    return Boolean(cache && cache.fetched
        && JSON.stringify(cache.options) === JSON.stringify(cacheKey(options))
        && now - Date.parse(cache.fetched) < options.maxAgeDays * 86400000);
}

/**
 * Catalogue for the options: the cache when fresh, otherwise MusicBrainz (the cache is rewritten).
 * When MusicBrainz fails and any cache exists, the stale cache is used and `warning` says so.
 * Returns {songs, fetched, source: "cache" | "musicbrainz" | "stale-cache", warning?}.
 */
async function loadCatalogue(options, {refresh = false, fetcher = fetchCatalogue} = {}) {
    const cache = readCache(options.cache);
    if (!refresh && isFresh(cache, options)) return {...cache, source: 'cache'};
    try {
        const catalogue = await fetcher(options);
        fs.mkdirSync(path.dirname(options.cache), {recursive: true});
        fs.writeFileSync(options.cache, `${JSON.stringify(catalogue, null, 2)}\n`);
        return {...catalogue, source: 'musicbrainz'};
    } catch (error) {
        if (!cache || !cache.songs) throw error;
        return {...cache, source: 'stale-cache', warning: `MusicBrainz unavailable (${error.message}), using cache from ${cache.fetched}`};
    }
}

module.exports = {API, browseAll, fetchCatalogue, cacheKey, isFresh, loadCatalogue};
