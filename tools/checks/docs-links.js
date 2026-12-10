// Relative links in Markdown files must point to existing files and headings.

const path = require('node:path');

const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;

/** GitHub-style heading anchor. */
function slugOf(heading) {
    return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

function anchorsOf(markdown) {
    const anchors = new Set();
    let inCode = false;
    for (const line of String(markdown).split(/\r?\n/)) {
        if (line.startsWith('```')) inCode = !inCode;
        const match = !inCode && /^#{1,6}\s+(.*)$/.exec(line);
        if (match) anchors.add(slugOf(match[1]));
    }
    return anchors;
}

/** Relative links of a Markdown text, code blocks and external URLs skipped: [{target, anchor, line}]. */
function linksOf(markdown) {
    const links = [];
    let inCode = false;
    String(markdown).split(/\r?\n/).forEach((line, index) => {
        if (line.startsWith('```')) inCode = !inCode;
        if (inCode) return;
        for (const [, href] of line.replace(/`[^`]*`/g, '').matchAll(LINK)) {
            if (/^[a-z]+:/i.test(href)) continue;
            const [target, anchor] = href.split('#');
            links.push({target, anchor, line: index + 1});
        }
    });
    return links;
}

/**
 * Issues for a set of files. `files` maps a repo-relative path to its content (Markdown) and is the universe of
 * existing paths together with `exists(path)` for non-Markdown targets.
 */
function check(files, exists) {
    const issues = [];
    for (const [file, content] of Object.entries(files)) {
        for (const {target, anchor, line} of linksOf(content)) {
            const resolved = target ? path.posix.normalize(path.posix.join(path.posix.dirname(file), target)) : file;
            if (target && !(resolved in files) && !exists(resolved)) {
                issues.push({file, line, message: `broken link: ${target}`});
            } else if (anchor && resolved.endsWith('.md') && resolved in files
                && !anchorsOf(files[resolved]).has(anchor)) {
                issues.push({file, line, message: `missing heading #${anchor} in ${resolved}`});
            }
        }
    }
    return issues;
}

module.exports = {slugOf, anchorsOf, linksOf, check};
