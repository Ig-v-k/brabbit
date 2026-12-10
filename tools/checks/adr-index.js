// Every ADR file in docs/adr/ is listed in docs/adr/README.md, and ADR numbers are unique and sequential.

const ADR_FILE = /^(\d{4})-[a-z0-9-]+\.md$/;

/** fileNames: names in docs/adr/; index: README.md content. */
function check(fileNames, index, directory = 'docs/adr') {
    const issues = [];
    const adrs = fileNames.filter(name => ADR_FILE.test(name) && !name.startsWith('0000-')).sort();
    adrs.forEach((name, position) => {
        const number = Number(ADR_FILE.exec(name)[1]);
        if (number !== position + 1) issues.push({file: `${directory}/${name}`, message: `expected number ${String(position + 1).padStart(4, '0')}`});
        if (!index.includes(`(${name})`)) issues.push({file: `${directory}/README.md`, message: `${name} is not listed`});
    });
    for (const name of fileNames) {
        if (name !== 'README.md' && !ADR_FILE.test(name)) {
            issues.push({file: `${directory}/${name}`, message: 'name must be NNNN-kebab-title.md'});
        }
    }
    return issues;
}

module.exports = {check};
