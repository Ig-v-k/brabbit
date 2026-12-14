// Picking a few suggestions from the missing songs. Pure: the same seed gives the same picks.

/** Deterministic 32-bit generator (mulberry32) from a string seed. Returns () => [0, 1). */
function random(seed) {
    let state = 0;
    for (const char of String(seed)) state = (Math.imul(state, 31) + char.charCodeAt(0)) | 0;
    return () => {
        state = (state + 0x6D2B79F5) | 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

/** Today's seed, "2026-12-14": suggestions change once a day, repeated runs on one day agree. */
function dailySeed(now = new Date()) {
    const pad = number => String(number).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** `count` songs, chosen without repeats; order "random" (seeded), "oldest" or "newest" by year. */
function pick(songs, {count = 3, seed = dailySeed(), order = 'random'} = {}) {
    const list = [...songs];
    if (order === 'oldest' || order === 'newest') {
        const sign = order === 'oldest' ? 1 : -1;
        list.sort((a, b) => sign * ((a.year || 9999) - (b.year || 9999)) || a.track.localeCompare(b.track));
        return list.slice(0, count);
    }
    if (order !== 'random') throw new Error(`unknown order "${order}" (random, oldest, newest)`);
    const next = random(seed);
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, count);
}

module.exports = {random, dailySeed, pick};
