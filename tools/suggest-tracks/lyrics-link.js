// Lyrics link: a click on the suggestions toast opens the lyrics template (lyrics.txt) for pasting a new song.
// Windows starts protocol links from toasts without an app of its own, so the toast launches "brabbit-lyrics:" and
// the toast script (re)registers that protocol for the current user (HKCU, no admin) to open the file with its
// default app. Pure text builders; the PowerShell runs in the toast notifier.

const PROTOCOL = 'brabbit-lyrics';

/** URI the toast launches. */
const uri = () => `${PROTOCOL}:`;

/** Command the protocol runs: the file opens in its default app (explorer.exe follows the file association). */
const openCommand = file => `explorer.exe "${file}"`;

/**
 * PowerShell lines that register the protocol for the current user. The command travels as base64: paths may hold
 * characters PowerShell treats as quotes.
 */
function registerScript(file) {
    const command = Buffer.from(openCommand(file), 'utf8').toString('base64');
    return [
        `$key = 'HKCU:\\Software\\Classes\\${PROTOCOL}'`,
        "New-Item -Path \"$key\\shell\\open\\command\" -Force | Out-Null",
        "Set-ItemProperty -Path $key -Name '(default)' -Value 'URL:brabbit lyrics'",
        "Set-ItemProperty -Path $key -Name 'URL Protocol' -Value ''",
        `Set-ItemProperty -Path "$key\\shell\\open\\command" -Name '(default)' -Value ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${command}')))`
    ];
}

module.exports = {PROTOCOL, uri, openCommand, registerScript};
