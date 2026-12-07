[CmdletBinding()]
param(
    [switch]$Pull
)

$ErrorActionPreference = 'Stop'

function Invoke-GitCapture {
    param([string[]]$GitArguments)

    $output = & git @GitArguments 2>$null
    if ($LASTEXITCODE -ne 0) {
        throw "git $($GitArguments -join ' ') failed with exit code $LASTEXITCODE."
    }
    return $output
}

if (-not (Test-Path -LiteralPath (Join-Path (Get-Location) '.git'))) {
    throw 'This script must run from the MindLoom Git work tree.'
}

$branch = (Invoke-GitCapture @('rev-parse', '--abbrev-ref', 'HEAD')) | Select-Object -First 1
$remoteHeadBefore = $null
$hasUpstream = $true

try {
    $remoteHeadBefore = Invoke-GitCapture @('rev-parse', 'origin/main')
} catch {
    $remoteHeadBefore = $null
}

Write-Output "branch=$branch"
Write-Output 'Running git fetch origin...'
& git fetch origin
if ($LASTEXITCODE -ne 0) {
    throw 'git fetch origin failed. Check network access and GitHub authentication.'
}

$porcelain = Invoke-GitCapture @('status', '--porcelain')
$clean = [string]::IsNullOrWhiteSpace(($porcelain | Out-String).Trim())
Write-Output "working_tree_clean=$clean"

try {
    $upstream = Invoke-GitCapture @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
    $localHead = (Invoke-GitCapture @('rev-parse', 'HEAD')) | Select-Object -First 1
    $remoteHead = (Invoke-GitCapture @('rev-parse', '@{u}')) | Select-Object -First 1
    Write-Output "upstream=$upstream"
    Write-Output "local_head=$localHead"
    Write-Output "remote_head=$remoteHead"
    Write-Output "heads_equal=$($localHead -eq $remoteHead)"
} catch {
    $hasUpstream = $false
    Write-Output 'upstream=NOT_SET'
}

$statePath = Join-Path (Get-Location) 'PROJECT_STATE.md'
if (-not (Test-Path -LiteralPath $statePath)) {
    throw 'PROJECT_STATE.md is missing. Refuse to start without the handoff state file.'
}

$stateLines = Get-Content -LiteralPath $statePath -Encoding UTF8
foreach ($label in @('Durum:', 'Aktif milestone:', 'Aktif branch:', 'Aktif issue:')) {
    $line = $stateLines | Where-Object { $_.IndexOf($label, [System.StringComparison]::Ordinal) -ge 0 } | Select-Object -First 1
    if ($line) {
        Write-Output $line
    } else {
        Write-Output "state_missing_field=$label"
    }
}

$nextActionHeadingIndex = -1
for ($index = 0; $index -lt $stateLines.Count; $index++) {
    if ($stateLines[$index] -match '^##\s+5\.\s') {
        $nextActionHeadingIndex = $index
        break
    }
}
if ($nextActionHeadingIndex -ge 0) {
    $nextActionIndex = $nextActionHeadingIndex + 1
    while ($nextActionIndex -lt $stateLines.Count -and [string]::IsNullOrWhiteSpace($stateLines[$nextActionIndex])) {
        $nextActionIndex++
    }
    if ($nextActionIndex -lt $stateLines.Count) {
        Write-Output "next_action=$($stateLines[$nextActionIndex])"
    } else {
        Write-Output 'state_missing_field=next_action'
    }
} else {
    Write-Output 'state_missing_field=next_action_section'
}

if ($Pull.IsPresent) {
    if (-not $clean) {
        throw 'Cannot pull with a dirty work tree. Commit, stash, or inspect changes first.'
    }
    if (-not $hasUpstream) {
        throw 'Cannot pull because the current branch has no upstream.'
    }

    & git pull --ff-only
    if ($LASTEXITCODE -ne 0) {
        throw 'git pull --ff-only failed. Resolve the divergence before continuing.'
    }
    Write-Output 'pull=fast-forward'
}

if (-not $clean) {
    Write-Output 'WARNING: dirty work tree. Inspect changes before editing anything.'
}

exit 0
