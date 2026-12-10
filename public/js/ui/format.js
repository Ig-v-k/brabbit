// Format: numbers and distributions -> display strings. Pure, no DOM.

const Format = (() => {
    const number = (value, digits = 0) => value.toLocaleString('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    });

    const percent = (value, digits = 1) => `${number(value * 100, digits)}%`;

    /** [[key, count], ...] -> '"key": 12 times, ...' */
    const ranked = (pairs, suffix = 'times') =>
        pairs.map(([key, count]) => `"${key}": ${number(count)} ${suffix}`).join(', ');

    /** Percentage distribution like `1: 79.4%, 2: 17.0%, ...` (only buckets with at least `min` share). */
    function distribution(counts, min = 0.005) {
        const all = Object.values(counts).reduce((sum, count) => sum + count, 0);
        return Object.entries(counts)
            .sort((a, b) => Number(a[0]) - Number(b[0]))
            .filter(([, count]) => count / all >= min)
            .map(([key, count]) => `${key}: ${percent(count / all)}`)
            .join(', ');
    }

    /** "1 track" / "3 tracks" */
    const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

    return Object.freeze({number, percent, ranked, distribution, plural});
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Format;
}
