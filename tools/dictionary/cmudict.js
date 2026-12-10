// CMU Pronouncing Dictionary format: "word PH1 PH2 ..." per line, "word(2)" for alternatives, ";;;" or "#" comments.
// Vowel phonemes carry a stress digit (AH0, EY1), so syllables = phonemes ending with a digit.

const ENTRY = /^([^\s(]+)(?:\(\d+\))?\s+(.+?)(?:\s+#.*)?$/;

const syllablesOfPhonemes = phonemes => phonemes.split(/\s+/).filter(phoneme => /\d$/.test(phoneme)).length;

/** {word: syllables} with the first pronunciation of every word, words in lower case. */
function parse(text) {
    const result = {};
    for (const line of String(text).split(/\r?\n/)) {
        if (!line || line.startsWith(';;;') || line.startsWith('#')) continue;
        const match = ENTRY.exec(line.trim());
        if (!match) continue;
        const word = match[1].toLowerCase();
        if (!(word in result)) result[word] = syllablesOfPhonemes(match[2]);
    }
    return result;
}

module.exports = {parse, syllablesOfPhonemes};
