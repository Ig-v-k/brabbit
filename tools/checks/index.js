#!/usr/bin/env node
// Runs every repository check (npm run check). Each check is a pure module; this file only reads the repository.

const fs = require('node:fs');
const path = require('node:path');
const {report} = require('./report.js');
const changelog = require('./changelog.js');
const docsLinks = require('./docs-links.js');
const adrIndex = require('./adr-index.js');

const ROOT = path.join(__dirname, '..', '..');
const SKIP = new Set(['.git', 'node_modules', '.idea']);
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function markdownFiles(directory = '') {
    return fs.readdirSync(path.join(ROOT, directory), {withFileTypes: true}).flatMap(entry => {
        const relative = path.posix.join(directory, entry.name);
        if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : markdownFiles(relative);
        return entry.name.endsWith('.md') ? [relative] : [];
    });
}

const CHECKS = {
    'changelog': () => changelog.check(read('CHANGELOG.md')),
    'docs links': () => {
        const files = Object.fromEntries(markdownFiles().map(file => [file, read(file)]));
        return docsLinks.check(files, file => fs.existsSync(path.join(ROOT, file)));
    },
    'adr index': () => adrIndex.check(fs.readdirSync(path.join(ROOT, 'docs', 'adr')), read('docs/adr/README.md'))
};

function main() {
    let failed = 0;
    for (const [name, run] of Object.entries(CHECKS)) failed += report(name, run());
    if (!failed) process.stdout.write(`checks ok: ${Object.keys(CHECKS).join(', ')}\n`);
    return failed ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = {CHECKS, markdownFiles};
