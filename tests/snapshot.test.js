const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {SNAPSHOT, build, serialize, differences} = require('../tools/snapshot.js');
const data = require('../public/data.js');

test('every number matches tests/snapshots/metrics.json (update: node tools/snapshot.js --write)', () => {
    const expected = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
    const actual = JSON.parse(serialize(build(data)));
    assert.deepEqual(differences(expected, actual), []);
});

test('differences lists changed, added and removed paths', () => {
    assert.deepEqual(differences({a: 1, b: {c: 2, d: 3}}, {a: 1, b: {c: 5}, e: 0}), ['b.c', 'b.d', 'e']);
});
