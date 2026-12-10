// Tokenizer: lyrics text -> normalized words. The rules are documented in docs/METRICS.md#tokenization.

const Tokenizer = ((Annotations) => {
    /**
     * Splits lyrics into normalized words.
 * - annotations are not words ("[*laughs*]", "*[Dr Dre]*", see Annotations)
     * - lower case, curly quotes -> ', accents removed ("Déjà" -> "deja")
     * - tokens containing digits are dropped ("2Pac", "24/7", "'73")
     * - stutters are collapsed ("L-l-l-let" -> "let", "My-my-myself" -> "myself"), but whole-word repeats are
 *   separate words ("bye-bye" -> "bye", "bye"; "ooh-ooh-ooh" -> 3 words)
     * - hyphens and other punctuation split words ("space-bound" -> "space", "bound")
     * - apostrophes inside a word are kept ("don't", "it's"), on the edges removed ("'cause" -> "cause", "lookin'" -> "lookin")
     */
    function wordsOf(text) {
        return Annotations.strip(text)
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .replace(/[‘’ʼ`]/g, "'")
            .replace(/\S*\d\S*/g, ' ')
            .replace(/\b([a-z]+)-(?=(?:\1-)*\1[a-z'])/g, '')
            .replace(/[^a-z'\s]+/g, ' ')
            .replace(/(^|\s)'+/g, '$1')
            .replace(/'+(?=\s|$)/g, '')
            .split(/\s+/)
            .filter(word => word.length > 0);
    }

    return Object.freeze({wordsOf});
})(typeof Annotations !== 'undefined' ? Annotations : require('./annotations.js'));

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tokenizer;
}
