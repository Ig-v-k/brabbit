const test = require('node:test');
const assert = require('node:assert/strict');
const commitMessage = require('../tools/checks/commit-message.js');
const changelog = require('../tools/checks/changelog.js');
const docsLinks = require('../tools/checks/docs-links.js');
const adrIndex = require('../tools/checks/adr-index.js');
const {CHECKS} = require('../tools/checks/index.js');

const messages = issues => issues.map(issue => issue.message);

test('commit message: valid Conventional Commits and generated messages pass', () => {
    for (const message of ['feat(metrics): add rhyme density', 'data: add "Title"', 'fix!: redefine NWI',
        'docs(adr): record decision\n\nWhy it matters.\n\nRefs: #1', 'Merge branch \'master\' into feat/x',
        'Revert "feat: x"', 'chore: tidy\n# comment from git editor\n']) {
        assert.deepEqual(commitMessage.check(message), [], message);
    }
});

test('commit message: wrong format, type, period, length and missing blank line fail', () => {
    assert.match(messages(commitMessage.check('Just a title'))[0], /not "type\(scope\): summary"/);
    assert.match(messages(commitMessage.check('feature: x'))[0], /unknown type/);
    assert.deepEqual(messages(commitMessage.check('fix: x.')), ['summary ends with a period']);
    assert.match(messages(commitMessage.check(`feat: ${'x'.repeat(80)}`))[0], /max 72/);
    assert.match(messages(commitMessage.check('feat: x\nbody without blank line'))[0], /second line/);
});

const CHANGELOG = `# Changelog

## [Unreleased]

### Added

- x

## [1.1.0] - 2026-02-01

### Data

- y

## [1.0.0] - 2026-01-01

## Legacy 0.x - 2025

[Unreleased]: https://example.com
`;

test('changelog: valid file passes', () => {
    assert.deepEqual(changelog.check(CHANGELOG), []);
});

test('changelog: order, sections, headings and Unreleased are enforced', () => {
    const broken = CHANGELOG
        .replace('## [Unreleased]', '## Unreleased')
        .replace('### Data', '### Misc')
        .replace('[1.0.0] - 2026-01-01', '[1.2.0] - 2026-03-01');
    assert.deepEqual(messages(changelog.check(broken)), [
        'heading "## Unreleased" is not "## [X.Y.Z] - yyyy-mm-dd"',
        'unknown section "Misc", use: Added, Changed, Deprecated, Removed, Fixed, Security, Data',
        'version 1.2.0 must be lower than 1.1.0 above it',
        'date 2026-03-01 is later than 2026-02-01 above it',
        'missing "## [Unreleased]" section'
    ]);
});

test('docs links: files and headings resolved relative to the linking file', () => {
    const files = {
        'README.md': '[a](docs/A.md#two-words) [b](docs/missing.md) [c](https://x.y) `[d](no.md)` [e](tools/x.js)',
        'docs/A.md': '# A\n## Two words\n[up](../README.md) [bad](#nope)\n```\n[code](skip.md)\n```'
    };
    const issues = docsLinks.check(files, file => file === 'tools/x.js');
    assert.deepEqual(issues.map(({file, message}) => `${file} ${message}`), [
        'README.md broken link: docs/missing.md',
        'docs/A.md missing heading #nope in docs/A.md'
    ]);
    assert.equal(docsLinks.slugOf('Phase 1 — Modular core'), 'phase-1--modular-core');
});

test('adr index: listed, sequential, well named', () => {
    const index = '[1](0001-a.md) [2](0002-b.md)';
    assert.deepEqual(adrIndex.check(['README.md', '0000-template.md', '0001-a.md', '0002-b.md'], index), []);
    assert.deepEqual(messages(adrIndex.check(['README.md', '0001-a.md', '0003-c.md', 'Notes.md'], index)), [
        'expected number 0002', '0003-c.md is not listed', 'name must be NNNN-kebab-title.md'
    ]);
});

test('repository passes its own checks', () => {
    for (const [name, run] of Object.entries(CHECKS)) assert.deepEqual(run(), [], name);
});
