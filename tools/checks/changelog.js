// CHANGELOG.md format check (Keep a Changelog + Data section, see ADR-0005).

const SECTIONS = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security', 'Data'];
const RELEASE = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/;
const LEGACY = /^## Legacy /;

function compareVersions(left, right) {
    const a = left.split('.').map(Number);
    const b = right.split('.').map(Number);
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
}

/** Issues of a changelog text: [] when valid. */
function check(text, file = 'CHANGELOG.md') {
    const issues = [];
    const lines = String(text).split(/\r?\n/);
    const issue = (index, message) => issues.push({file, line: index + 1, message});
    const releases = [];
    let unreleased = -1;
    let inRelease = false;
    let sectionsSeen = new Set();

    lines.forEach((line, index) => {
        if (line.startsWith('## ')) {
            sectionsSeen = new Set();
            inRelease = true;
            if (line === '## [Unreleased]') {
                if (unreleased >= 0) issue(index, 'second [Unreleased] section');
                if (releases.length) issue(index, '[Unreleased] must come before releases');
                unreleased = index;
                return;
            }
            if (LEGACY.test(line)) {
                inRelease = false;
                return;
            }
            const match = RELEASE.exec(line);
            if (!match) return issue(index, `heading "${line}" is not "## [X.Y.Z] - yyyy-mm-dd"`);
            const [, version, date] = match;
            if (Number.isNaN(Date.parse(`${date}T00:00:00Z`))) issue(index, `invalid date ${date}`);
            const previous = releases[releases.length - 1];
            if (previous && compareVersions(version, previous.version) >= 0) {
                issue(index, `version ${version} must be lower than ${previous.version} above it`);
            }
            if (previous && date > previous.date) issue(index, `date ${date} is later than ${previous.date} above it`);
            releases.push({version, date});
        } else if (line.startsWith('### ') && inRelease) {
            const name = line.slice(4).trim();
            if (!SECTIONS.includes(name)) issue(index, `unknown section "${name}", use: ${SECTIONS.join(', ')}`);
            if (sectionsSeen.has(name)) issue(index, `duplicate section "${name}"`);
            sectionsSeen.add(name);
        }
    });
    if (unreleased < 0) issues.push({file, message: 'missing "## [Unreleased]" section'});
    return issues;
}

module.exports = {SECTIONS, compareVersions, check};
