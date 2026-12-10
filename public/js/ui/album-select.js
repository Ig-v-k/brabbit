// AlbumSelect: the album selector. options() is pure; init() fills the <select> and reports changes.

const AlbumSelect = ((Stats, Format) => {
    const ALL = '';

    /** [{label, value}] for every album, oldest first. */
    const options = songs => Stats.albums(songs).map(({album, year, tracks}) =>
        ({label: `${album} (${year}, ${Format.plural(tracks, 'track')})`, value: album}));

    /** Fills the selector; onSelect(songsOfSelection) runs on every change. */
    function init(songs, onSelect) {
        const select = Dom.byId('album');
        for (const {label, value} of options(songs)) select.add(new Option(label, value));
        select.addEventListener('change', () => onSelect(Stats.byAlbum(songs, select.value === ALL ? '' : select.value)));
    }

    return Object.freeze({options, init});
})(
    typeof Stats !== 'undefined' ? Stats : require('../core/stats.js'),
    typeof Format !== 'undefined' ? Format : require('./format.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AlbumSelect;
}
