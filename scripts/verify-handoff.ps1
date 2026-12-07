[CmdletBinding()]
param(
    [string]$BaseBranch = 'origin/main'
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
if ($branch -eq 'main') {
    throw 'Handoff must happen on a feature branch, not directly on main.'
}

$porcelain = Invoke-GitCapture @('status', '--porcelain')
$clean = [string]::IsNullOrWhiteSpace(($porcelain | Out-String).Trim())
if (-not $clean) {
    throw 'Dirty work tree. Commit, push, or explicitly continue work before handing off.'
}

& git diff --check "$BaseBranch...HEAD"
if ($LASTEXITCODE -ne 0) {
    throw 'git diff --check found whitespace errors in the handoff diff.'
}

$upstream = $null
try {
    $upstream = Invoke-GitCapture @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
} catch {
    throw 'Current branch has no upstream. Push the feature branch before handoff.'
}

$localHead = (Invoke-GitCapture @('rev-parse', 'HEAD')) | Select-Object -First 1
$remoteHead = (Invoke-GitCapture @('rev-parse', '@{u}')) | Select-Object -First 1
if ($localHead -ne $remoteHead) {
    throw "Local and remote heads differ. local=$localHead remote=$remoteHead"
}

$changedFiles = Invoke-GitCapture @('diff', '--name-only', "$BaseBranch...HEAD")
if (-not $changedFiles -or ($changedFiles | Measure-Object).Count -eq 0) {
    throw 'No changed files found against the base branch.'
}

$stateChanged = $false
foreach ($file in $changedFiles) {
    if ($file -eq 'PROJECT_STATE.md') {
        $stateChanged = $true
        break
    }
}
if (-not $stateChanged) {
    throw 'PROJECT_STATE.md was not updated in this handoff diff.'
}

foreach ($file in $changedFiles) {
    if ($file -match '(^|/)\.env(\.|$)' -and $file -notmatch '\.example$') {
        throw "Environment file is tracked in the handoff diff: $file"
    }
}

$statePath = Join-Path (Get-Location) 'PROJECT_STATE.md'
if (-not (Test-Path -LiteralPath $statePath)) {
    throw 'PROJECT_STATE.md is missing.'
}

$stateText = (Get-Content -LiteralPath $statePath -Encoding UTF8) -join "`n"
foreach ($required in @(
    '## 1. ',
    '## 2. ',
    '## 4. ',
    '## 5. ',
    '## 6. ',
    '## 8. '
)) {
    if (-not $stateText.Contains($required)) {
        throw "PROJECT_STATE.md is missing required section: $required"
    }
}

if ($stateText -match '<sha>|\[TODO[^\]]*\]') {
    throw 'PROJECT_STATE.md still contains a placeholder value.'
}

Write-Output "branch=$branch"
Write-Output "base_branch=$BaseBranch"
Write-Output "local_head=$localHead"
Write-Output "remote_head=$remoteHead"
Write-Output 'working_tree_clean=True'
Write-Output 'state_file_updated=True'
Write-Output 'handoff_verification=PASSED'
exit 0
