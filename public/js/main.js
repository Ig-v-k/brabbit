// Composition root: data -> normalized songs -> page blocks. No logic of its own.

document.addEventListener('DOMContentLoaded', () => {
    const songs = data.map(song => Lyrics.makeEntry(song));

    function renderSelection(selection) {
        MetricTiles.render(selection);
        Summary.render(selection);
        TracksTable.render(selection);
        WordsPanel.render(selection);
    }

    Dom.setText('version', `v${VERSION}`);
    AlbumSelect.init(songs, renderSelection);
    WordsPanel.bind();
    renderSelection(songs);
});
