#!/usr/bin/env node
// Verifies track dates (first release of each song, ADR-0007) against MusicBrainz.
//   node tools/release-dates.js                 report: data date vs MusicBrainz first release, per track
//   node tools/release-dates.js --apply         replace a data date when MusicBrainz has an EARLIER full date
//   --track NAME (repeatable)  only these tracks;  --json  machine-readable;  --data PATH  another data.js
// Never runs on the page. MusicBrainz asks for at most one request per second.

const brabbit = require('./brabbit.js');
const MusicBrainz = require('./release-dates/musicbrainz.js');

const ARTIST = 'Eminem';
const USER_AGENT = 'lyrics-stats-tool/1.0';
const DELAY_MS = 1100;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function lookup(title, attempts = 5) {
    let response;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        response = await fetch(MusicBrainz.searchUrl(title, ARTIST), {headers: {'User-Agent': USER_AGENT, Accept: 'application/json'}});
        // 503 = rate limited: wait longer and retry.
        if (response.status !== 503 || attempt === attempts) break;
        await sleep(DELAY_MS * 2 ** attempt);
    }
    if (!response.ok) throw new Error(`MusicBrainz HTTP ${response.status} for "${title}"`);
    const body = await response.json();
    return MusicBrainz.firstRelease(body.recordings || [], title, ARTIST);
}

/** [{track, album, date, release, verdict}] for the songs; `lookupRelease` injectable for tests. */
async function verify(songs, lookupRelease = lookup, delay = DELAY_MS) {
    const results = [];
    for (const [index, song] of songs.entries()) {
        if (index) await sleep(delay);
        const release = await lookupRelease(song.track);
        results.push({track: song.track, album: song.album, date: song.date, release,
            verdict: MusicBrainz.compare(song.date, release)});
    }
    return results;
}

function parseArgs(argv) {
    const args = {tracks: []};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--apply') args.apply = true;
        else if (argv[i] === '--json') args.json = true;
        else if (argv[i] === '--track') args.tracks.push(argv[++i]);
        else if (argv[i] === '--data') args.file = argv[++i];
        else throw new Error(`unknown argument ${argv[i]}`);
    }
    return args;
}

function line({track, date, release, verdict}) {
    const found = release ? `${release.date} https://musicbrainz.org/recording/${release.recording}` : '-';
    return `${verdict.padEnd(9)} ${track.padEnd(32)} data ${date}  musicbrainz ${found}`;
}

async function main(argv) {
    const args = parseArgs(argv);
    const all = brabbit.loadData(args.file);
    const wanted = args.tracks.map(track => track.toLowerCase());
    const songs = wanted.length ? all.filter(song => wanted.includes(song.track.toLowerCase())) : all;
    const results = await verify(songs);
    const applied = [];
    if (args.apply) {
        for (const result of results.filter(item => item.verdict === 'earlier')) {
            const date = MusicBrainz.toDataDate(result.release.date);
            brabbit.updateTrack(result.track, {date}, {file: args.file});
            applied.push({track: result.track, from: result.date, to: date});
        }
    }
    if (args.json) {
        process.stdout.write(`${JSON.stringify({results, applied}, null, 2)}\n`);
    } else {
        results.forEach(result => process.stdout.write(`${line(result)}\n`));
        const counts = {};
        results.forEach(({verdict}) => (counts[verdict] = (counts[verdict] || 0) + 1));
        process.stdout.write(`\n${Object.entries(counts).map(([verdict, count]) => `${verdict} ${count}`).join(', ')}\n`);
        applied.forEach(({track, from, to}) => process.stdout.write(`applied: ${track} ${from} -> ${to}\n`));
    }
    return 0;
}

if (require.main === module) {
    main(process.argv.slice(2)).then(code => (process.exitCode = code), error => {
        process.stderr.write(`error: ${error.message}\n`);
        process.exitCode = 1;
    });
}

module.exports = {verify, parseArgs, line};
