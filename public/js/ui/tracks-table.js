// TracksTable: sortable per-track table. rows() and sorted() are pure; render(songs) builds the DOM.

const TracksTable = ((Stats, Format) => {
    const COLUMNS = [
        ['track', 'Track', row => row.track],
        ['album', 'Album', row => row.album],
        ['year', 'Year', row => row.year],
        ['total', 'Words', row => Format.number(row.total)],
        ['unique', 'Unique', row => Format.number(row.unique)],
        ['ratio', 'Unique ratio', row => Format.percent(row.ratio)],
        ['mattr', 'MATTR', row => Format.percent(row.mattr)]
    ];
    const state = {key: 'mattr', descending: true};

    const rows = songs => songs.map(Stats.trackStats);

    /** Rows sorted in place by a column; strings by locale, numbers numerically. */
    function sorted(tableRows, key, descending) {
        return tableRows.sort((a, b) => {
            const comparison = typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key];
            return descending ? -comparison : comparison;
        });
    }

    /** Next sort state after clicking a column: same column flips, a new one starts descending for numbers. */
    function nextState(current, key, sample) {
        const descending = current.key === key ? !current.descending : typeof sample[key] !== 'string';
        return {key, descending};
    }

    function headerCell(key, label, tableRows, redraw) {
        const cell = document.createElement('th');
        const button = document.createElement('button');
        const active = key === state.key;
        button.type = 'button';
        button.textContent = label + (active ? (state.descending ? ' ▼' : ' ▲') : '');
        button.addEventListener('click', () => {
            Object.assign(state, nextState(state, key, tableRows[0]));
            redraw();
        });
        cell.setAttribute('aria-sort', active ? (state.descending ? 'descending' : 'ascending') : 'none');
        cell.append(button);
        return cell;
    }

    function bodyRow(row) {
        const tableRow = document.createElement('tr');
        for (const [, , value] of COLUMNS) {
            const cell = document.createElement('td');
            cell.textContent = value(row);
            tableRow.append(cell);
        }
        return tableRow;
    }

    function render(songs) {
        const tableRows = rows(songs);
        const table = Dom.byId('tracks-table');

        function draw() {
            sorted(tableRows, state.key, state.descending);
            const head = document.createElement('tr');
            head.append(...COLUMNS.map(([key, label]) => headerCell(key, label, tableRows, draw)));
            const thead = document.createElement('thead');
            const tbody = document.createElement('tbody');
            thead.append(head);
            tbody.append(...tableRows.map(bodyRow));
            table.replaceChildren(thead, tbody);
        }

        draw();
    }

    return Object.freeze({COLUMNS, rows, sorted, nextState, render});
})(
    typeof Stats !== 'undefined' ? Stats : require('../core/stats.js'),
    typeof Format !== 'undefined' ? Format : require('./format.js')
);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TracksTable;
}
