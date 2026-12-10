// Annotations: non-sung marks inside lyrics ("[Chorus]", "*[Dr Dre]*", "[*laughs*]", "*laughs*").
// One pattern for the text rules (Lyrics) and the tokenizer, so both agree on what is not a word.

const Annotations = (() => {
    const PATTERN = /\*?\[[^\]\n]*\]\*?|\*[^*\n]+\*/g;

    /** Text with every annotation replaced by a space. */
    const strip = text => String(text).replace(PATTERN, ' ');

    /** The annotations found in a text, in order. */
    const find = text => String(text).match(PATTERN) || [];

    return Object.freeze({PATTERN, strip, find});
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Annotations;
}
