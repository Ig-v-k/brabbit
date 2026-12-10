// Page version. Must equal "version" in package.json (enforced by tests/version.test.js).
const VERSION = '2.1.0';

if (typeof module !== 'undefined' && module.exports) {
    module.exports = VERSION;
}
