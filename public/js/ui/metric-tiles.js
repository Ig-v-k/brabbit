// MetricTiles: the "<metric>-val" lines of the statistic list.
// texts(songs) is pure ({elementId: text}); render(songs) writes it to the page.

const MetricTiles = ((Stats, Metrics, Collections, Format, SYLLABLES) => {
    function evolutionText(songs) {
        const evolution = Stats.evolution(songs);
        if (evolution.trend === 'n/a') {
            const years = evolution.periods.map(period => period.year).join(', ');
            return `n/a, selection covers a single year (${years})`;
        }
        const sign = evolution.perDecade > 0 ? '+' : '';
        const periods = evolution.periods.map(period => `${period.year}: ${Format.percent(period.mattr)}`).join(' · ');
        return `${evolution.trend} (${sign}${Format.number(evolution.perDecade * 100, 1)} pp of MATTR per decade, ` +
            `r = ${Format.number(evolution.r, 2)}). ${periods}`;
    }

    function posText(words) {
        const counts = Metrics.posCounts(words);
        const shares = Collections.sortBy(Object.entries(counts), 'desc')
            .map(([tag, count]) => `${tag}: ${Format.percent(count / words.length)}`)
            .join(', ');
        return `${shares}. The dictionary recognizes ${Format.percent(Metrics.posCoverage(words))} of words`;
    }

    function pronounText(words) {
        const {i, you, ratio} = Metrics.pronounFocus(words);
        const counts = `"I" ${Format.number(i)} vs "you" ${Format.number(you)}`;
        if (ratio !== null) return `${counts}, ratio ${Format.number(ratio, 2)}×`;
        return i > 0 ? `${counts}, only "I"` : `${counts}, no "I" or "you"`;
    }

    function texts(songs) {
        const words = Stats.wordsOf(songs);
        const {count: hapaxCount, share: hapaxShare} = Metrics.hapax(words);
        const syllables = Metrics.syllables(words, SYLLABLES.words);
        const fromDictionary = Metrics.syllableCoverage(words, SYLLABLES.words);
        const characters = Metrics.characterCount(words);
        return {
            'unique-val': `${Format.number(Metrics.unique(words))} words`,
            'total-val': `${Format.number(Metrics.total(words))} words`,
            'uniqueRatio-val': Format.percent(Metrics.uniqueRatio(words), 2),
            'mattr-val': Format.percent(Metrics.MATTR(words), 2),
            'nwi-val': `a new word every ${Format.number(Metrics.NWI(words), 2)} words`,
            'repeat-val': `a word returns after ${Format.number(Metrics.repeatInterval(words), 0)} words on average`,
            'hapax-val': `${Format.number(hapaxCount)} words (${Format.percent(hapaxShare)} of vocabulary) used only once`,
            'evolution-val': evolutionText(songs),
            'syllables-val': `avg ${Format.number(Metrics.averageOf(syllables), 2)} per word. ${Format.distribution(syllables)}. ` +
                `${Format.percent(fromDictionary)} of words from the CMU pronouncing dictionary, the rest estimated`,
            'character-val': `avg ${Format.number(Metrics.averageOf(characters), 2)} letters per word. ` +
                Format.distribution(characters, 0.01),
            'pos-val': posText(words),
            'lexical-val': `${Format.percent(Metrics.lexicalDensity(words))} content words`,
            'pronoun-val': pronounText(words),
            'top3-val': Format.ranked(Metrics.topWords(words, 3)),
            'top5content-val': Format.ranked(Metrics.topWords(words, 5, true))
        };
    }

    const render = songs => Dom.setTexts(texts(songs));

    return Object.freeze({texts, render});
})(
    typeof Stats !== 'undefined' ? Stats : require('../core/stats.js'),
    typeof Metrics !== 'undefined' ? Metrics : require('../core/metrics.js'),
    typeof Collections !== 'undefined' ? Collections : require('../core/collections.js'),
    typeof Format !== 'undefined' ? Format : require('./format.js'),
    typeof SYLLABLES !== 'undefined' ? SYLLABLES : require('../../syllables.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = MetricTiles;
}
