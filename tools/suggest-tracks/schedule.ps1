<#
.SYNOPSIS
    Registers (or removes) a Windows scheduled task that runs the brabbit track suggester.

.EXAMPLE
    .\tools\suggest-tracks\schedule.ps1 -Daily 09:00                  # toast every day at 09:00
    .\tools\suggest-tracks\schedule.ps1 -AtLogon -Notify console      # console window at logon, waits for a key
    .\tools\suggest-tracks\schedule.ps1 -Daily 20:00 -AtLogon -Count 5
    .\tools\suggest-tracks\schedule.ps1 -Remove

.NOTES
    Runs as the current user, only when logged on (toasts and windows need a session). Options not given here
    (order, types, cache age) come from suggest-tracks.json in the repo root, see docs/SUGGEST.md.
#>
[CmdletBinding()]
param(
    [string] $Daily,                  # HH:mm
    [switch] $AtLogon,
    [ValidateSet('toast', 'console', 'toast,console')]
    [string] $Notify = 'toast',
    [int] $Count = 0,                 # 0 = from the config file (default 3)
    [string] $Name = 'brabbit suggest tracks',
    [switch] $Remove
)
$ErrorActionPreference = 'Stop'

if ($Remove) {
    Unregister-ScheduledTask -TaskName $Name -Confirm:$false
    Write-Host "Removed task '$Name'."
    return
}
if (-not $Daily -and -not $AtLogon) { throw 'Give -Daily HH:mm and/or -AtLogon (or -Remove).' }

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$node = (Get-Command node -ErrorAction Stop).Source
$script = Join-Path $root 'tools\suggest-tracks.js'
$arguments = "`"$script`" --notify $Notify"
if ($Count -gt 0) { $arguments += " --count $Count" }

if ($Notify -like '*console*') {
    # A visible window that stays until a key is pressed.
    $action = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument "/c `"`"$node`" $arguments & pause`"" -WorkingDirectory $root
} else {
    # Toast only: no window. conhost --headless keeps node's console hidden (Windows 10 1809+).
    $action = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless `"$node`" $arguments" -WorkingDirectory $root
}

$triggers = @()
if ($Daily) { $triggers += New-ScheduledTaskTrigger -Daily -At ([datetime]::ParseExact($Daily, 'HH:mm', $null)) }
if ($AtLogon) {
    $logon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
    $logon.Delay = 'PT1M'             # let the desktop settle before the toast
    $triggers += $logon
}

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $Name -Action $action -Trigger $triggers -Settings $settings -Principal $principal `
    -Description 'brabbit: songs not in the data yet (tools/suggest-tracks.js)' -Force | Out-Null
Write-Host "Registered task '$Name': $((@($Daily, $(if ($AtLogon) { 'at logon' })) | Where-Object { $_ }) -join ', '), notify $Notify."
Write-Host "Run now: Start-ScheduledTask -TaskName '$Name'"
