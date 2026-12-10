// Lyrics text service: normalization, validation and data.js serialization.
// No DOM and no file system here: the same code runs in the browser (global `Lyrics`) and in Node (require).

const Lyrics = (() => {
    const CYRILLIC = /[Ѐ-ӿ]/g;
    // Cyrillic letters that look like latin ones (copy-paste from some lyrics sites).
    const HOMOGLYPHS = {
        'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't',
        'у': 'y', 'х': 'x', 'і': 'i', 'ї': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ԛ': 'q', 'ԝ': 'w',
        'А': 'A', 'В': 'B', 'Е': 'E', 'Ё': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T',
        'У': 'Y', 'Х': 'X', 'І': 'I', 'Ї': 'I', 'Ј': 'J', 'Ѕ': 'S'
    };
    const INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
    const SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
    const LINE_BREAKS = /[\r\n\u2028\u2029]/;
    // "[Chorus]", "[Verse 1: Eminem]", "*[Dr Dre]*", "[*fart sound*]", "*laughs*"
    const ANNOTATIONS = /\*?\[[^\]\n]*\]\*?|\*[^*\n]+\*/g;
    const DATE = /^(\d{2})\.(\d{2})\.(\d{4})$/;
    const FIELDS = ['track', 'album', 'date', 'text'];
    const FIRST_YEAR = 1988;

    /**
     * Brings pasted lyrics to the data.js format: one line, single spaces.
     * Always: BOM and invisible characters removed, exotic spaces -> " ", lines joined, blank lines dropped.
     * Options (all off by default, data.js keeps annotations and quotes as published):
     * - stripAnnotations: removes "[Chorus]", "*[Dr Dre]*", "*laughs*"
     * - fixHomoglyphs: cyrillic look-alikes -> latin ("hеllo" with cyrillic "е" -> "hello")
     * - straightQuotes: ‘’ “” -> ' "
     * - dashes: "—" and "–" -> "-"
     */
    function normalize(raw, options = {}) {
        let text = String(raw ?? '').replace(INVISIBLE, '').replace(SPACES, ' ');
        if (options.stripAnnotations) text = text.replace(ANNOTATIONS, ' ');
        if (options.fixHomoglyphs) text = fixHomoglyphs(text);
        if (options.straightQuotes) text = text.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"');
        if (options.dashes) text = text.replace(/[—–]/g, '-');
        return text
            .split(/\r\n|[\r\n\u2028\u2029]/)
            .map(line => line.trim())
            .filter(line => line.length > 0)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function fixHomoglyphs(text) {
        return String(text).replace(CYRILLIC, letter => HOMOGLYPHS[letter] ?? letter);
    }

    function issue(level, code, message) {
        return {level, code, message};
    }

    /** Problems of one text. level "error" breaks data rules, "warning" is fixable by normalize(). */
    function textIssues(text) {
        const issues = [];
        if (typeof text !== 'string' || !text.trim()) return [issue('error', 'empty', 'empty text')];
        const cyrillic = text.match(CYRILLIC);
        if (cyrillic) {
            const letters = [...new Set(cyrillic)];
            const fixable = letters.every(letter => letter in HOMOGLYPHS);
            issues.push(issue('error', 'cyrillic',
                `cyrillic letters: ${letters.join(' ')}${fixable ? ' (fixable with fixHomoglyphs)' : ''}`));
        }
        if (LINE_BREAKS.test(text)) issues.push(issue('error', 'line-break', 'line breaks inside text'));
        const invisible = text.match(INVISIBLE);
        if (invisible) issues.push(issue('error', 'invisible', `${invisible.length} invisible characters`));
        const exoticSpaces = text.match(SPACES);
        if (exoticSpaces) issues.push(issue('warning', 'space-char', `${exoticSpaces.length} non-standard spaces`));
        const doubleSpaces = text.match(/ {2,}/g);
        if (doubleSpaces) issues.push(issue('warning', 'double-space', `${doubleSpaces.length} multiple spaces`));
        if (text !== text.trim()) issues.push(issue('warning', 'edge-space', 'leading or trailing whitespace'));
        return issues;
    }

    function dateIssues(date) {
        const match = DATE.exec(date ?? '');
        if (!match) return [issue('error', 'date-format', `bad date "${date}", expected dd.mm.yyyy`)];
        const [, day, month, year] = match.map(Number);
        const parsed = new Date(year, month - 1, day);
        if (parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
            return [issue('error', 'date-impossible', `impossible date ${date}`)];
        }
        if (year < FIRST_YEAR || year > new Date().getFullYear()) {
            return [issue('error', 'date-range', `year out of range ${date}`)];
        }
        return [];
    }

    /** Problems of one entry; existingTracks are names of the other tracks (duplicate check, case ignored). */
    function entryIssues(entry, existingTracks = []) {
        const issues = [];
        for (const key of FIELDS.filter(field => field !== 'text')) {
            const value = entry?.[key];
            if (typeof value !== 'string' || !value.trim()) issues.push(issue('error', 'empty', `empty ${key}`));
            else if (value !== value.trim()) issues.push(issue('warning', 'edge-space', `${key} has edge whitespace`));
        }
        if (entry?.date) issues.push(...dateIssues(entry.date));
        issues.push(...textIssues(entry?.text));
        const name = String(entry?.track ?? '').trim().toLowerCase();
        if (name && existingTracks.some(track => track.trim().toLowerCase() === name)) {
            issues.push(issue('error', 'duplicate', `track "${entry.track}" already exists`));
        }
        return issues;
    }

    /** Problems of the whole data set: [{track, index, level, code, message}]. */
    function datasetIssues(songs) {
        const found = [];
        songs.forEach((song, index) => {
            const others = songs.slice(0, index).map(other => other.track ?? '');
            for (const problem of entryIssues(song, others)) found.push({track: song.track, index, ...problem});
        });
        return found;
    }

    const errorsOf = issues => issues.filter(problem => problem.level === 'error');

    /** Normalized entry ready to be stored; text options as in normalize(). */
    function makeEntry({track, album, date, text}, options = {}) {
        return {
            track: normalize(track),
            album: normalize(album),
            date: String(date ?? '').trim(),
            text: normalize(text, options)
        };
    }

    // Safe inside a JS template literal.
    function escapeTemplate(text) {
        return String(text).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
    }

    function entrySource({track, album, date, text}) {
        const head = JSON.stringify({track, album, date}).slice(0, -1);
        return `    ${head},"text":\`${escapeTemplate(text)}\`}`;
    }

    /** Whole data.js content, in the exact format of the file (one track per line). */
    function dataSource(songs) {
        return 'const data = [\n'
            + songs.map(entrySource).join(',\n')
            + '\n]\n\nif (typeof module !== \'undefined\' && module.exports) {\n    module.exports = data;\n}\n';
    }

    function findIndex(songs, track) {
        const name = String(track ?? '').trim().toLowerCase();
        return songs.findIndex(song => song.track.toLowerCase() === name);
    }

    /** Short facts about a text, handy for a CLI summary or UI preview. */
    function summary(text) {
        const words = String(text ?? '').split(/\s+/).filter(Boolean);
        return {characters: String(text ?? '').length, words: words.length};
    }

    return {
        normalize, fixHomoglyphs, textIssues, dateIssues, entryIssues, datasetIssues, errorsOf,
        makeEntry, escapeTemplate, entrySource, dataSource, findIndex, summary, FIELDS
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Lyrics;
}
