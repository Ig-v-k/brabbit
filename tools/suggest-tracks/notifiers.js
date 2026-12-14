// Notifiers: where suggestions go. Each notifier takes the result {suggestions, missing, total, ...} and a context
// {write, run, lyrics?}; text builders are pure, side effects go through the context so tests (and other systems) can swap them.
// Add a notifier: one function here, registered in NOTIFIERS by name.

const LyricsLink = require('./lyrics-link.js');

/** "Title — Album (2010)" */
function label({track, album, year}) {
    return `${track} — ${album}${year ? ` (${year})` : ''}`;
}

/** Headline: how many catalogue songs are missing. */
function headline({missing, total}) {
    return missing ? `brabbit: ${missing} of ${total} catalogue songs are not in the data` : `brabbit: all ${total} catalogue songs are in the data`;
}

/** Plain text for a console: headline, numbered suggestions, optional warning. */
function text(result) {
    const lines = [headline(result)];
    if (result.suggestions.length) lines.push('Suggested to add:', ...result.suggestions.map((song, i) => `  ${i + 1}. ${label(song)}`));
    if (result.warning) lines.push(`warning: ${result.warning}`);
    return `${lines.join('\n')}\n`;
}

const escapeXml = value => String(value).replace(/[<>&"']/g, char =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'})[char]);

/** Width of one toast line in characters; longer lines wrap and push the last suggestion out. */
const TOAST_WIDTH = 40;

/** Cut to `width` characters with an ellipsis. */
function fit(value, width) {
    const chars = [...String(value)];
    return chars.length <= width ? chars.join('') : `${chars.slice(0, width - 1).join('').trimEnd()}…`;
}

/** Toast title, one line: "brabbit · 208/250 not added". */
function toastTitle({missing, total}) {
    return missing ? `brabbit · ${missing}/${total} not added` : `brabbit · all ${total} added`;
}

/** Toast body lines, console style: "1 │ Title · Album · 2010", one toast line each; the year is never cut. */
function toastLines({suggestions}) {
    if (!suggestions.length) return ['Nothing to add.'];
    return suggestions.slice(0, 3).map(({track, album, year}, i) => {
        const head = `${i + 1} │ `;
        const tail = year ? ` · ${year}` : '';
        return head + fit([track, album].filter(Boolean).join(' · '), TOAST_WIDTH - head.length - tail.length) + tail;
    });
}

/**
 * Toast XML (Windows ToastGeneric). Windows shows at most three text elements (title up to 2 lines, body up to 4),
 * so the title is one short line and all suggestions share one body element, one line each.
 * With `launch` (a URI) a click on the toast or on its button opens that URI.
 */
function toastXml(result, {launch} = {}) {
    const open = launch ? ` activationType="protocol" launch="${escapeXml(launch)}"` : '';
    const actions = launch ? `<actions><action content="Open lyrics.txt" activationType="protocol" arguments="${escapeXml(launch)}"/></actions>` : '';
    return `<toast${open}><visual><binding template="ToastGeneric"><text>${escapeXml(toastTitle(result))}</text>`
        + `<text>${escapeXml(toastLines(result).join('\n'))}</text></binding></visual>${actions}</toast>`;
}

/**
 * PowerShell (Windows PowerShell 5.1) script that shows the toast under the PowerShell app id. The XML travels as
 * base64: PowerShell treats typographic quotes (’ ‘ “ ”) in titles as string delimiters.
 * With `lyrics` (absolute path of the lyrics template) a click opens that file (lyrics-link.js).
 */
function toastScript(result, {lyrics} = {}) {
    const xml = Buffer.from(toastXml(result, lyrics ? {launch: LyricsLink.uri()} : {}), 'utf8').toString('base64');
    return [
        ...(lyrics ? LyricsLink.registerScript(lyrics) : []),
        '[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null',
        '[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null',
        '$xml = New-Object Windows.Data.Xml.Dom.XmlDocument',
        `$xml.LoadXml([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${xml}')))`,
        "$appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe'",
        '[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show([Windows.UI.Notifications.ToastNotification]::new($xml))'
    ].join('\n');
}

/** powershell.exe arguments for a script (UTF-16LE base64, no quoting issues). */
function powershellArgs(script) {
    return ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')];
}

const NOTIFIERS = {
    console: (result, {write}) => write(text(result)),
    json: (result, {write}) => write(`${JSON.stringify(result, null, 2)}\n`),
    toast: (result, {run, lyrics}) => run('powershell.exe', powershellArgs(toastScript(result, {lyrics})))
};

/** Runs the named notifiers in order; unknown names fail before anything is sent. */
function notify(result, names, context) {
    const unknown = names.filter(name => !NOTIFIERS[name]);
    if (unknown.length) throw new Error(`unknown notifier ${unknown.join(', ')} (${Object.keys(NOTIFIERS).join(', ')})`);
    names.forEach(name => NOTIFIERS[name](result, context));
}

module.exports = {NOTIFIERS, label, headline, text, escapeXml, fit, toastTitle, toastLines, toastXml, toastScript, powershellArgs, notify};
