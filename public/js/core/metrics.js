// Metrics: numbers from a list of words (output of Tokenizer.wordsOf). Definitions: docs/METRICS.md.
// Every function takes words, so the same metric serves a track, an album, a year or the whole catalogue.

const Metrics = ((Lexicon, Collections) => {
    const MATTR_WINDOW = 100;
    const VOWELS = 'aeiouy';
    const POS_LISTS = [
        ['article', Lexicon.ARTICLES], ['determiner', Lexicon.DETERMINERS], ['pronoun', Lexicon.PRONOUNS],
        ['preposition', Lexicon.PREPOSITIONS], ['conjunction', Lexicon.CONJUNCTIONS],
        ['auxiliary', Lexicon.AUXILIARIES], ['verb', Lexicon.VERBS], ['interjection', Lexicon.INTERJECTIONS]
    ].map(([tag, list]) => [tag, new Set(list)]);
    const FIRST_PERSON = new Set(Lexicon.FIRST_PERSON);
    const SECOND_PERSON = new Set(Lexicon.SECOND_PERSON);

    /** Occurrences of every word: {word: count}. */
    function counts(words) {
        return Collections.tally(words);
    }

    function total(words) {
        return words.length;
    }

    function unique(words) {
        return new Set(words).size;
    }

    /** Type-token ratio: unique / total, in range 0..1. Depends heavily on text length. */
    function uniqueRatio(words) {
        const all = total(words);
        return all === 0 ? 0 : unique(words) / all;
    }

    /** New Word Interval: on average a new (not yet used) word appears every N words. total / unique. */
    function NWI(words) {
        const uniques = unique(words);
        return uniques === 0 ? 0 : total(words) / uniques;
    }

    /** Average distance (in words) between two uses of the same word. */
    function repeatInterval(words) {
        const last = {};
        let sum = 0;
        let repeats = 0;
        words.forEach((word, index) => {
            if (word in last) {
                sum += index - last[word];
                repeats++;
            }
            last[word] = index;
        });
        return repeats === 0 ? 0 : sum / repeats;
    }

    /**
     * Moving-Average Type-Token Ratio: mean unique ratio of every window of `size` consecutive words.
     * Unlike the plain ratio, it doesn't drop for longer texts, so tracks, albums and years can be compared.
     */
    function MATTR(words, size = MATTR_WINDOW) {
        if (words.length === 0) {
            return 0;
        }
        if (words.length <= size) {
            return new Set(words).size / words.length;
        }
        const window = new Map();
        for (let i = 0; i < size; i++) {
            window.set(words[i], (window.get(words[i]) || 0) + 1);
        }
        let sum = window.size;
        for (let i = size; i < words.length; i++) {
            const out = words[i - size];
            const left = window.get(out) - 1;
            if (left === 0) {
                window.delete(out);
            } else {
                window.set(out, left);
            }
            window.set(words[i], (window.get(words[i]) || 0) + 1);
            sum += window.size;
        }
        const windows = words.length - size + 1;
        return sum / windows / size;
    }

    /** Hapax legomena: words used exactly once; count and share of unique words. */
    function hapax(words) {
        const all = counts(words);
        const once = Object.values(all).filter(count => count === 1).length;
        const uniques = Object.keys(all).length;
        return {count: once, share: uniques === 0 ? 0 : once / uniques};
    }

    /** Heuristic syllables of one word: vowel groups, minus a silent final "e", at least 1. */
    function estimateSyllables(word) {
        let count = 0;
        let previousIsVowel = false;
        for (const char of word) {
            const isVowel = VOWELS.includes(char);
            if (isVowel && !previousIsVowel) {
                count++;
            }
            previousIsVowel = isVowel;
        }
        // silent "e": make, love, white (but: table, the)
        if (count > 1 && word.endsWith('e') && !word.endsWith('le') && !VOWELS.includes(word[word.length - 2])) {
            count--;
        }
        return Math.max(count, 1);
    }

    /**
     * Syllables of one word: from the pronunciation dictionary {word: syllables} when known, else estimated.
     * At least 1: a sung word takes a beat even without a vowel phoneme ("hmm", "shh").
     */
    function syllablesOf(word, dictionary = {}) {
        if (!Object.prototype.hasOwnProperty.call(dictionary, word)) return estimateSyllables(word);
        return Math.max(dictionary[word], 1);
    }

    /** Distribution of words by syllable count: {1: n, 2: n, ...}; dictionary as in syllablesOf. */
    function syllables(words, dictionary = {}) {
        return Collections.tally(words.map(word => syllablesOf(word, dictionary)));
    }

    /** Share of words whose syllables come from the dictionary, 0..1. */
    function syllableCoverage(words, dictionary = {}) {
        if (words.length === 0) {
            return 0;
        }
        return words.filter(word => Object.prototype.hasOwnProperty.call(dictionary, word)).length / words.length;
    }

    /** Distribution of words by character count (apostrophes not counted): {1: n, 2: n, ...} */
    function characterCount(words) {
        return Collections.tally(words.map(word => word.replace(/'/g, '').length));
    }

    /** Weighted mean of a distribution object {value: count}. */
    function averageOf(distribution) {
        let sum = 0;
        let n = 0;
        for (const [value, count] of Object.entries(distribution)) {
            sum += Number(value) * count;
            n += count;
        }
        return n === 0 ? 0 : sum / n;
    }

    /** Dictionary based part-of-speech tagging; words not in any list are "other" (mostly nouns/adjectives). */
    function pos(words) {
        return words.map(word => {
            const found = POS_LISTS.find(([, set]) => set.has(word));
            return {word, tag: found ? found[0] : 'other'};
        });
    }

    /** Count of words per part-of-speech tag: {article: n, ..., other: n}. */
    function posCounts(words) {
        return Collections.tally(pos(words).map(({tag}) => tag));
    }

    /** Share of words found in the part-of-speech dictionary (not tagged "other"), 0..1. */
    function posCoverage(words) {
        if (words.length === 0) {
            return 0;
        }
        return pos(words).filter(({tag}) => tag !== 'other').length / words.length;
    }

    /** Share of content words (everything except function words and interjections). */
    function lexicalDensity(words) {
        if (words.length === 0) {
            return 0;
        }
        return words.filter(word => !Lexicon.FUNCTION_WORDS.has(word)).length / words.length;
    }

    /** "I" vs "you" focus: counts of first and second person words; ratio = first / second, null without "you". */
    function pronounFocus(words) {
        let i = 0;
        let you = 0;
        for (const word of words) {
            if (FIRST_PERSON.has(word)) i++;
            else if (SECOND_PERSON.has(word)) you++;
        }
        return {i, you, ratio: you === 0 ? null : i / you};
    }

    /** Most frequent words as [word, count]. With `contentOnly` function words are skipped. */
    function topWords(words, n = 3, contentOnly = false) {
        return Collections.sortBy(Object.entries(counts(words)), 'desc')
            .filter(([word]) => !contentOnly || !Lexicon.FUNCTION_WORDS.has(word))
            .slice(0, n);
    }

    /** Words grouped by their ending of `slice` letters (experimental rhyme groups). */
    function rhymes(words, slice = -2) {
        const result = {};
        for (const raw of words) {
            const word = raw.toLowerCase().replace(/[^a-z]+$/, '');
            const sliced = word.slice(slice);
            (result[sliced] = result[sliced] || []).push(word);
        }
        return result;
    }

    return Object.freeze({
        MATTR_WINDOW, counts, total, unique, uniqueRatio, NWI, repeatInterval, MATTR, hapax,
        estimateSyllables, syllablesOf, syllables, syllableCoverage,
        characterCount, averageOf, pos, posCounts, posCoverage, lexicalDensity, pronounFocus, topWords, rhymes
    });
})(
    typeof Lexicon !== 'undefined' ? Lexicon : require('./lexicon.js'),
    typeof Collections !== 'undefined' ? Collections : require('./collections.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Metrics;
}
