// Generic array helpers. No domain knowledge, no dependencies.

const Collections = (() => {
    /** Values of one key of every object: pluck([{a: 1}, {a: 2}], 'a') -> [1, 2]. */
    function pluck(objects, key) {
        return objects.map(object => object[key]);
    }

    /** Sorts [key, number] pairs in place by the number: 'asc' | 'desc' (also 'ascending' / 'descending', 0 / 1). */
    function sortBy(pairs, order) {
        if (order === 'ascending' || order === 'asc' || order === 0) {
            pairs.sort((a, b) => a[1] - b[1]);
        } else if (order === 'descending' || order === 'desc' || order === 1) {
            pairs.sort((a, b) => b[1] - a[1]);
        }
        return pairs;
    }

    /** Occurrences of every value: tally(['a', 'b', 'a']) -> {a: 2, b: 1}. */
    function tally(values) {
        const result = {};
        for (const value of values) {
            result[value] = (result[value] || 0) + 1;
        }
        return result;
    }

    /** New array in random order (Fisher-Yates); `random` returns a number in [0, 1). */
    function shuffle(values, random = Math.random) {
        const result = [...values];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    return Object.freeze({pluck, sortBy, tally, shuffle});
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Collections;
}
