// Summary: the one-paragraph overview of a selection. text(songs) is pure; render(songs) writes it.

const Summary = ((Stats, Metrics, Format) => {
    function text(songs) {
        const words = Stats.wordsOf(songs);
        const rows = songs.map(Stats.trackStats).sort((a, b) => b.mattr - a.mattr);
        const richest = rows[0];
        const poorest = rows[rows.length - 1];
        const {share} = Metrics.hapax(words);
        const {ratio} = Metrics.pronounFocus(words);
        let result = `${Format.plural(songs.length, 'track')}, ${Format.number(Metrics.total(words))} words. ` +
            `A new word appears every ${Format.number(Metrics.NWI(words), 1)} words and ` +
            `${Format.percent(share, 0)} of the vocabulary is used only once. `;
        if (ratio !== null) {
            result += `"I" is said ${Format.number(ratio, 1)}× more often than "you". `;
        }
        if (rows.length > 1) {
            result += `Richest vocabulary: "${richest.track}" (MATTR ${Format.percent(richest.mattr)}), ` +
                `most repetitive: "${poorest.track}" (${Format.percent(poorest.mattr)}).`;
        }
        const total = Metrics.total(words);
        if (total < Metrics.MATTR_WINDOW) {
            result += ` Small selection (${Format.number(total)} words): below ${Metrics.MATTR_WINDOW} words MATTR equals ` +
                'the plain unique ratio, compare with care.';
        }
        return result;
    }

    const render = songs => Dom.setText('summary', text(songs));

    return Object.freeze({text, render});
})(
    typeof Stats !== 'undefined' ? Stats : require('../core/stats.js'),
    typeof Metrics !== 'undefined' ? Metrics : require('../core/metrics.js'),
    typeof Format !== 'undefined' ? Format : require('./format.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Summary;
}
