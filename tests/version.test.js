const test = require('node:test');
const assert = require('node:assert/strict');

test('page version equals package.json version (single version source)', () => {
    assert.equal(require('../public/js/version.js'), require('../package.json').version);
});
