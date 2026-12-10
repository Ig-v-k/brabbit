// Shared CLI output for checks: one job, print issues and turn them into an exit code.
// An issue is {file?, line?, message}.

function formatIssue({file, line, message}) {
    const where = file ? `${file}${line ? `:${line}` : ''}: ` : '';
    return `${where}${message}`;
}

/** Prints issues of one named check; returns 0 when clean, 1 otherwise. */
function report(name, issues, stream = process.stderr) {
    if (!issues.length) return 0;
    stream.write(`${name}: ${issues.length} issue${issues.length === 1 ? '' : 's'}\n`);
    for (const issue of issues) stream.write(`  ${formatIssue(issue)}\n`);
    return 1;
}

module.exports = {formatIssue, report};
