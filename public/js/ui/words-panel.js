// WordsPanel: the words of the selection, the track list, the "Mix" and "Find word" buttons.

const WordsPanel = ((Stats, Tokenizer, Collections) => {
    /** Track list line: 'Tracks (3): ' + 'A • B • C'. */
    const trackList = songs => [`Tracks (${songs.length}): `, Collections.pluck(songs, 'track').join(' • ')];

    /** The same words in random order. */
    const mixed = (text, random) => Collections.shuffle(Tokenizer.wordsOf(text), random).join(' ');

    function render(songs) {
        Dom.setText('text', Stats.textOf(songs));
        const [title, tracks] = trackList(songs);
        const titleElement = document.createElement('b');
        titleElement.textContent = title;
        Dom.byId('tracks').replaceChildren(titleElement, tracks);
    }

    /** Buttons are bound once; they act on whatever is currently shown. */
    function bind() {
        Dom.on('mix-button', 'click', () => {
            const text = Dom.byId('text');
            text.textContent = mixed(text.textContent);
        });
        Dom.on('find-word-button', 'click', () => Dom.byId('findWordDialog').showModal());
    }

    return Object.freeze({trackList, mixed, render, bind});
})(
    typeof Stats !== 'undefined' ? Stats : require('../core/stats.js'),
    typeof Tokenizer !== 'undefined' ? Tokenizer : require('../core/tokenizer.js'),
    typeof Collections !== 'undefined' ? Collections : require('../core/collections.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = WordsPanel;
}
