// Stats: aggregation over song records {track, album, date, text}: selections, per-track rows, trends over time.

const Stats = ((Tokenizer, Metrics, Collections) => {
    /** Year from a "dd.mm.yyyy" date, or NaN. */
    function yearOf(date) {
        const parts = String(date).split('.');
        return parts.length >= 3 ? parseInt(parts[2], 10) : NaN;
    }

    /** All texts of the songs joined with spaces. */
    function textOf(songs) {
        return Collections.pluck(songs, 'text').join(' ');
    }

    /** Words of a selection, tokenized once. */
    function wordsOf(songs) {
        return Tokenizer.wordsOf(textOf(songs));
    }

    /** Songs of one album; `album` empty or undefined = all songs. */
    function byAlbum(songs, album) {
        return album ? songs.filter(song => song.album === album) : songs;
    }

    /** Albums with their first release year and track count, oldest first: [{album, year, tracks}]. */
    function albums(songs) {
        return [...new Set(Collections.pluck(songs, 'album'))]
            .map(album => {
                const ofAlbum = byAlbum(songs, album);
                return {album, year: Math.min(...ofAlbum.map(song => yearOf(song.date))), tracks: ofAlbum.length};
            })
            .sort((a, b) => a.year - b.year);
    }

    /** Least squares line y = slope * x + intercept, plus Pearson correlation r. */
    function linearRegression(points) {
        const n = points.length;
        if (n < 2) {
            return {slope: 0, intercept: n ? points[0].y : 0, r: 0};
        }
        const meanX = points.reduce((sum, point) => sum + point.x, 0) / n;
        const meanY = points.reduce((sum, point) => sum + point.y, 0) / n;
        let sxy = 0, sxx = 0, syy = 0;
        for (const {x, y} of points) {
            sxy += (x - meanX) * (y - meanY);
            sxx += (x - meanX) ** 2;
            syy += (y - meanY) ** 2;
        }
        const slope = sxx === 0 ? 0 : sxy / sxx;
        const r = sxx === 0 || syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
        return {slope, intercept: meanY - slope * meanX, r};
    }

    /** Vocabulary richness (MATTR) per release year, all songs of a year pooled together. */
    function MATTRPeriods(songs) {
        const years = {};
        for (const song of songs) {
            const year = yearOf(song.date);
            (years[year] = years[year] || []).push(song.text);
        }
        return Object.entries(years)
            .map(([year, texts]) => ({
                year: Number(year),
                songs: texts.length,
                mattr: Metrics.MATTR(Tokenizer.wordsOf(texts.join(' ')))
            }))
            .sort((a, b) => a.year - b.year);
    }

    /**
     * Evolution of vocabulary richness over time: linear trend of per-song MATTR by release year.
     * `perDecade` is the change of MATTR (0..1) per 10 years; trend is "increased" / "decreased" / "stable".
     */
    function evolution(songs, threshold = 0.01) {
        const periods = MATTRPeriods(songs);
        if (periods.length < 2) {
            return {trend: 'n/a', perDecade: 0, r: 0, periods};
        }
        const points = songs.map(song => ({x: yearOf(song.date), y: Metrics.MATTR(Tokenizer.wordsOf(song.text))}));
        const {slope, r} = linearRegression(points);
        const perDecade = slope * 10;
        let trend = 'stable';
        if (perDecade >= threshold) trend = 'increased';
        else if (perDecade <= -threshold) trend = 'decreased';
        return {trend, perDecade, r, periods};
    }

    /** Per track row for the tracks table. */
    function trackStats(song) {
        const words = Tokenizer.wordsOf(song.text);
        const uniques = Metrics.unique(words);
        return {
            track: song.track,
            album: song.album || '',
            year: yearOf(song.date),
            total: words.length,
            unique: uniques,
            ratio: words.length ? uniques / words.length : 0,
            mattr: Metrics.MATTR(words)
        };
    }

    /** Rhyme patterns over songs (experimental, not displayed yet): {"ayay": n, ...}. */
    function rhymePatterns(songs) {
        const result = {};
        for (const song of songs) {
            const groups = Metrics.rhymes(Tokenizer.wordsOf(song.text));
            for (const ending in groups) {
                if (groups[ending].length > 1) {
                    const pattern = ending.repeat(groups[ending].length);
                    result[pattern] = (result[pattern] || 0) + 1;
                }
            }
        }
        return result;
    }

    return Object.freeze({
        yearOf, textOf, wordsOf, byAlbum, albums, linearRegression, MATTRPeriods, evolution, trackStats, rhymePatterns
    });
})(
    typeof Tokenizer !== 'undefined' ? Tokenizer : require('./tokenizer.js'),
    typeof Metrics !== 'undefined' ? Metrics : require('./metrics.js'),
    typeof Collections !== 'undefined' ? Collections : require('./collections.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Stats;
}
