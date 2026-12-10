const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const brabbit = require('../tools/brabbit.js');

const SONGS = [
    {track: 'First', album: 'One', date: '01.01.2000', text: 'alpha beta'},
    {track: 'Second', album: 'Two', date: '02.02.2002', text: 'gamma  delta'}
];

function tempData(songs = SONGS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brabbit-'));
    const file = path.join(dir, 'data.js');
    fs.writeFileSync(file, brabbit.Lyrics.dataSource(songs));
    return file;
}

function cli(argv, stdin = '') {
    const output = {stdout: '', stderr: ''};
    const stdinFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'brabbit-in-')), 'stdin.txt');
    fs.writeFileSync(stdinFile, stdin);
    const fd = fs.openSync(stdinFile, 'r');
    try {
        const code = brabbit.run(argv, {
            stdin: {isTTY: false, fd},
            stdout: {write: text => (output.stdout += text)},
            stderr: {write: text => (output.stderr += text)}
        });
        return {code, ...output};
    } finally {
        fs.closeSync(fd);
    }
}

test('addTrack normalizes and appends, dryRun writes nothing', () => {
    const file = tempData();
    const input = {track: 'Third', album: 'Three', date: '03.03.2003', text: 'one\n\ntwo'};
    brabbit.addTrack(input, {file, dryRun: true});
    assert.equal(brabbit.loadData(file).length, 2);
    const {entry} = brabbit.addTrack(input, {file});
    assert.equal(entry.text, 'one two');
    assert.deepEqual(brabbit.loadData(file).at(-1), entry);
});

test('addTrack refuses errors and leaves the file untouched', () => {
    const file = tempData();
    const before = fs.readFileSync(file, 'utf8');
    assert.throws(() => brabbit.addTrack({track: 'first', album: 'X', date: '01.01.2000', text: 'x'}, {file}),
        error => error instanceof brabbit.LyricsError && error.issues[0].code === 'duplicate');
    assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('updateTrack, removeTrack and fixData change only what they should', () => {
    const file = tempData();
    brabbit.updateTrack('second', {text: 'new\ntext', newTrack: 'Second v2'}, {file});
    assert.deepEqual(brabbit.loadData(file)[1], {track: 'Second v2', album: 'Two', date: '02.02.2002', text: 'new text'});
    brabbit.removeTrack('First', {file});
    assert.deepEqual(brabbit.loadData(file).map(song => song.track), ['Second v2']);
    assert.throws(() => brabbit.removeTrack('Nope', {file}), /not found/);

    const messy = tempData();
    assert.deepEqual(brabbit.fixData({file: messy, dryRun: true}).changed, ['Second']);
    assert.equal(brabbit.loadData(messy)[1].text, 'gamma  delta');
    brabbit.fixData({file: messy});
    assert.equal(brabbit.loadData(messy)[1].text, 'gamma delta');
});

test('cli format reads stdin and applies options', () => {
    const result = cli(['format', '--strip-annotations'], '[Intro]\nline one\n\nline two\n');
    assert.equal(result.code, 0);
    assert.equal(result.stdout, 'line one line two\n');
});

test('cli skips # comment lines of an input file, the lyrics.txt template has no text', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brabbit-txt-'));
    const input = path.join(dir, 'lyrics.txt');
    fs.writeFileSync(input, '# how to\r\n  # indented comment\none\n\ntwo # not a comment\n');
    assert.equal(cli(['format', input]).stdout, 'one two # not a comment\n');
    assert.equal(cli(['format', '--text', '# kept']).stdout, '# kept\n');
    const template = path.join(__dirname, '..', 'lyrics.txt');
    assert.equal(cli(['format', template]).stdout, '\n');
});

test('cli add from stdin, check, list, show', () => {
    const file = tempData();
    const added = cli(['add', '--data', file, '--track', 'Third', '--album', 'Three', '--date', '03.03.2003'], 'a\nb');
    assert.equal(added.code, 0, added.stderr);
    assert.match(added.stdout, /added "Third" \(Three, 03.03.2003\), 2 words/);
    assert.equal(cli(['show', '--data', file, '--track', 'third']).stdout, 'a b\n');
    assert.match(cli(['list', '--data', file, '--album', 'three']).stdout, /^Third \| Three/);

    const check = cli(['check', '--all', '--data', file]);
    assert.equal(check.code, 0);
    assert.match(check.stderr, /warning: Second: 1 multiple spaces/);
    assert.equal(cli(['check', '--text', 'hеllo']).code, 1);
});

test('cli exit codes: refused operation 1, bad usage 2', () => {
    const file = tempData();
    assert.equal(cli(['add', '--data', file, '--track', 'X', '--album', 'Y', '--date', '99.99.2000', '--text', 'z']).code, 1);
    assert.equal(cli(['add', '--data', file, '--track', 'X']).code, 2);
    assert.equal(cli(['nope']).code, 2);
    assert.equal(cli(['format', '--wat']).code, 2);
    assert.equal(cli(['help']).code, 0);
});

test('cli works as a separate process from any directory', () => {
    const file = tempData();
    const script = path.join(__dirname, '..', 'tools', 'brabbit.js');
    const output = execFileSync(process.execPath, [script, 'list', '--json'], {
        cwd: os.tmpdir(), env: {...process.env, BRABBIT_DATA: file}, encoding: 'utf8'
    });
    assert.deepEqual(JSON.parse(output).map(song => song.track), ['First', 'Second']);
});
