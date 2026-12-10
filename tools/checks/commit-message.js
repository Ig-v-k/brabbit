#!/usr/bin/env node
// Conventional Commits check for one commit message (see CONTRIBUTING.md#commit-messages).
//   node tools/checks/commit-message.js FILE          (used by .githooks/commit-msg)
//   node tools/checks/commit-message.js --range A..B  (used by CI on pull requests)

const TYPES = ['feat', 'fix', 'data', 'perf', 'refactor', 'docs', 'test', 'ci', 'build', 'chore', 'revert'];
const MAX_SUBJECT = 72;
const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[a-z0-9-]+)\))?(?<breaking>!)?: (?<summary>.+)$/;
// Messages git writes itself.
const GENERATED = /^(Merge (branch|pull request|remote-tracking branch|tag) |Revert ")/;

/** Strips comment lines git adds in the editor and trailing blank lines. */
function cleanMessage(raw) {
    return String(raw).split(/\r?\n/).filter(line => !line.startsWith('#')).join('\n').trim();
}

/** Issues of one message: [] when valid. */
function check(raw) {
    const message = cleanMessage(raw);
    const [subject = '', separator, ...body] = message.split('\n');
    if (GENERATED.test(subject)) return [];
    const issues = [];
    const match = HEADER.exec(subject);
    if (!match) {
        issues.push({message: `subject "${subject}" is not "type(scope): summary"`});
    } else {
        const {type, summary} = match.groups;
        if (!TYPES.includes(type)) issues.push({message: `unknown type "${type}", use one of: ${TYPES.join(', ')}`});
        if (/\.$/.test(summary)) issues.push({message: 'summary ends with a period'});
        if (summary !== summary.trim()) issues.push({message: 'summary has edge whitespace'});
    }
    if (subject.length > MAX_SUBJECT) issues.push({message: `subject is ${subject.length} chars, max ${MAX_SUBJECT}`});
    if (separator !== undefined && separator.trim() !== '') {
        issues.push({message: 'second line must be empty (subject, blank line, body)'});
    }
    return issues;
}

function commitsOf(range) {
    const {execFileSync} = require('node:child_process');
    const output = execFileSync('git', ['log', '--format=%H%x00%B%x1e', range], {encoding: 'utf8'});
    return output.split('\x1e').map(entry => entry.trim()).filter(Boolean).map(entry => {
        const [hash, message] = entry.split('\x00');
        return {hash: hash.slice(0, 7), message};
    });
}

function main(argv) {
    const {report} = require('./report.js');
    if (argv[0] === '--range') {
        const issues = commitsOf(argv[1]).flatMap(({hash, message}) =>
            check(message).map(issue => ({...issue, file: hash})));
        return report('commit messages', issues);
    }
    if (!argv[0]) {
        process.stderr.write('usage: commit-message.js FILE | --range A..B\n');
        return 2;
    }
    const issues = check(require('node:fs').readFileSync(argv[0], 'utf8'));
    if (issues.length) process.stderr.write('Commit message rules: CONTRIBUTING.md#commit-messages\n');
    return report('commit message', issues);
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {TYPES, MAX_SUBJECT, cleanMessage, check};
