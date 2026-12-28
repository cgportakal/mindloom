#requires -Version 5.1
<#
.SYNOPSIS
  Safe health check and opt-in update for the OpenCode engineering stack.

.DESCRIPTION
  Default (no switch) and -Check run read-only checks only.
  -Apply asks for confirmation, backs up %USERPROFILE%\.config\opencode, updates
  tools/plugins, reruns smoke checks, and prints rollback instructions on failure.
  Never register this script in Task Scheduler in -Apply mode; schedule -Check only.
#>
[CmdletBinding()]
param(
  [switch]$Check,
  [switch]$Apply
)

if ($Check -and $Apply) {
  Write-Host "Use either -Check or -Apply, not both." -ForegroundColor Red
  exit 2
}
if (-not $Check -and -not $Apply) { $Check = $true }

$ErrorActionPreference = 'Continue'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

$script:Results = New-Object System.Collections.ArrayList

function Add-Result {
  param([string]$Name, [string]$Status, [string]$Detail)
  $color = switch ($Status) {
    'PASS' { 'Green' }
    'WARN' { 'Yellow' }
    'FAIL' { 'Red' }
    default { 'Gray' }
  }
  [void]$script:Results.Add([pscustomobject]@{ Name = $Name; Status = $Status; Detail = $Detail })
  Write-Host ("[{0,-4}] {1,-28} {2}" -f $Status, $Name, $Detail) -ForegroundColor $color
}

function Invoke-Cmd {
  param([string]$Exe, [string[]]$Arguments, [int]$TimeoutMs = 60000)
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $Exe
  $psi.Arguments = ($Arguments | ForEach-Object {
    if ($_ -match '[\s"]') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
  }) -join ' '
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.WorkingDirectory = (Get-Location).Path
  try {
    $p = [System.Diagnostics.Process]::Start($psi)
  } catch {
    return [pscustomobject]@{ ExitCode = 1; Output = $_.Exception.Message }
  }
  $outTask = $p.StandardOutput.ReadToEndAsync()
  $errTask = $p.StandardError.ReadToEndAsync()
  if (-not $p.WaitForExit($TimeoutMs)) {
    try { $p.Kill() } catch {}
    return [pscustomobject]@{ ExitCode = 124; Output = 'timeout' }
  }
  $output = @()
  if ($outTask.Wait(5000)) { $output += $outTask.Result }
  if ($errTask.Wait(5000)) { $output += $errTask.Result }
  return [pscustomobject]@{ ExitCode = $p.ExitCode; Output = (($output -join "`n") -replace "`r", '').Trim() }
}

function Get-ToolPath([string]$Name) {
  # Prefer real executables over PowerShell/cmd shims so ProcessStartInfo can launch them directly.
  if ($Name -eq 'ast-grep') {
    $cand = Join-Path $env:APPDATA 'npm\node_modules\@ast-grep\cli\ast-grep.exe'
    if (Test-Path $cand) { return $cand }
  }
  if ($Name -eq 'bd') {
    $cand = Join-Path $env:APPDATA 'npm\node_modules\@beads\bd\bin\bd.exe'
    if (Test-Path $cand) { return $cand }
  }
  $cmds = @(Get-Command $Name -All -ErrorAction SilentlyContinue)
  foreach ($ext in @('.exe', '.cmd', '.bat')) {
    $hit = $cmds | Where-Object { $_.Source -and $_.Source.ToLowerInvariant().EndsWith($ext) } | Select-Object -First 1
    if ($hit) { return $hit.Source }
  }
  if ($cmds.Count -gt 0 -and $cmds[0].Source) { return $cmds[0].Source }
  return $null
}

function Get-OpenCodeCli {
  $cmd = Get-ToolPath 'opencode'
  if ($cmd) { return $cmd }
  $roots = @(
    (Join-Path $env:APPDATA 'rune-opencode.stable\cli'),
    (Join-Path $env:LOCALAPPDATA 'Programs\opencode')
  )
  foreach ($root in $roots) {
    if (Test-Path $root) {
      $found = Get-ChildItem $root -Recurse -Filter 'opencode-cli.exe' -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if ($found) { return $found.FullName }
    }
  }
  return $null
}

function Get-ProjectRoot {
  $candidate = Resolve-Path (Join-Path $PSScriptRoot '..\..') -ErrorAction SilentlyContinue
  if ($candidate) { return $candidate.Path }
  return (Get-Location).Path
}

function Invoke-StackChecks {
  $script:Results.Clear()
  $projectRoot = Get-ProjectRoot
  $oc = Get-OpenCodeCli
  $configDir = Join-Path $env:USERPROFILE '.config\opencode'

  # 1. OpenCode CLI
  if (-not $oc) {
    Add-Result 'opencode' 'FAIL' 'CLI not found (PATH or rune-opencode.stable\cli)'
  } else {
    $v = Invoke-Cmd $oc @('--version')
    if ($v.ExitCode -eq 0) { Add-Result 'opencode' 'PASS' ("{0} ({1})" -f $v.Output.Split("`n")[0], $oc) }
    else { Add-Result 'opencode' 'FAIL' ("exit {0}: {1}" -f $v.ExitCode, $v.Output) }
  }

  # 2. Plugins
  if ($oc) {
    $pl = Invoke-Cmd $oc @('plugin', 'list')
    $required = @('superpowers', 'opencode-beads', 'rtk', 'anti-loop-v2', 'cc-safety-net', 'opencode-github-sync')
    $missing = @($required | Where-Object { $pl.Output -notmatch ("(?m)^" + [regex]::Escape($_) + "\s") })
    if ($pl.ExitCode -eq 0 -and $missing.Count -eq 0) {
      Add-Result 'plugins' 'PASS' ($required -join ', ')
    } elseif ($pl.ExitCode -ne 0) {
      Add-Result 'plugins' 'FAIL' ("plugin list exit {0}" -f $pl.ExitCode)
    } else {
      Add-Result 'plugins' 'FAIL' ('missing: ' + ($missing -join ', '))
    }

    $pc = Invoke-Cmd $oc @('plugin', 'check') 90000
    $pcOne = ($pc.Output -replace "`n", ' | ')
    if ($pcOne.Length -gt 160) { $pcOne = $pcOne.Substring(0, 160) + '...' }
    if ($pc.ExitCode -eq 0) { Add-Result 'plugin-check' 'PASS' $pcOne }
    else { Add-Result 'plugin-check' 'WARN' ("exit {0}: {1}" -f $pc.ExitCode, $pcOne) }

    # 3. MCP servers
    $ml = Invoke-Cmd $oc @('mcp', 'list')
    $mustConnect = @('browse', 'context7', 'codebase-memory', 'ast-grep')
    $mustDisable = @('serena', 'playwright', 'mobile', 'dart')
    $bad = @()
    foreach ($name in $mustConnect) {
      if ($ml.Output -notmatch ("(?m)^.{1,3}\s+" + [regex]::Escape($name) + "\s+connected")) { $bad += "$name not connected" }
    }
    foreach ($name in $mustDisable) {
      if ($ml.Output -notmatch ("(?m)^.{1,3}\s+" + [regex]::Escape($name) + "\s+disabled")) { $bad += "$name not disabled" }
    }
    if ($bad.Count -eq 0) { Add-Result 'mcp-servers' 'PASS' '4 connected, 4 on-demand disabled' }
    else { Add-Result 'mcp-servers' 'FAIL' ($bad -join '; ') }
    if ($ml.Output -match 'supabase\s+needs authentication') {
      Add-Result 'mcp-supabase' 'WARN' 'needs OAuth (/mcps) - pre-existing'
    }
  }

  # 4. RTK
  if (Get-ToolPath 'rtk') {
    $rv = Invoke-Cmd 'rtk' @('--version')
    $rg = Invoke-Cmd 'rtk' @('gain')
    if ($rv.ExitCode -eq 0 -and $rg.ExitCode -eq 0 -and $rg.Output -notmatch 'not recognized|unrecognized') {
      $first = ($rg.Output -split "`n" | Select-Object -First 1)
      Add-Result 'rtk' 'PASS' ("{0}; gain: {1}" -f $rv.Output, $first)
    } else {
      Add-Result 'rtk' 'FAIL' ("version exit {0}, gain exit {1}" -f $rv.ExitCode, $rg.ExitCode)
    }
  } else {
    Add-Result 'rtk' 'FAIL' 'rtk not on PATH'
  }

  # 5. ast-grep
  $astGrepExe = Get-ToolPath 'ast-grep'
  if ($astGrepExe) {
    $av = Invoke-Cmd $astGrepExe @('--version')
    if ($av.ExitCode -eq 0) { Add-Result 'ast-grep' 'PASS' $av.Output }
    else { Add-Result 'ast-grep' 'FAIL' $av.Output }
  } else {
    Add-Result 'ast-grep' 'FAIL' 'ast-grep not on PATH'
  }

  # 6. codebase-memory-mcp
  if (Get-ToolPath 'codebase-memory-mcp') {
    $cv = Invoke-Cmd 'codebase-memory-mcp' @('--version')
    $cfg = Invoke-Cmd 'codebase-memory-mcp' @('config', 'get', 'auto_index')
    $lp = Invoke-Cmd 'codebase-memory-mcp' @('cli', '--quiet', 'list_projects', '{}') 60000
    if ($cv.ExitCode -eq 0 -and $cfg.Output -match 'true' -and $lp.ExitCode -eq 0) {
      Add-Result 'codebase-memory-mcp' 'PASS' ("{0}; auto_index=true; list_projects ok" -f $cv.Output)
    } else {
      Add-Result 'codebase-memory-mcp' 'FAIL' ("version={0}; auto_index={1}; list={2}" -f $cv.Output, $cfg.Output, $lp.ExitCode)
    }
  } else {
    Add-Result 'codebase-memory-mcp' 'FAIL' 'not on PATH'
  }

  # 7. bd
  $bdExe = Get-ToolPath 'bd'
  if ($bdExe) {
    $bv = Invoke-Cmd $bdExe @('--version')
    Push-Location $projectRoot
    try { $bc = Invoke-Cmd $bdExe @('setup', 'opencode', '--check') } finally { Pop-Location }
    if ($bv.ExitCode -eq 0 -and $bc.ExitCode -eq 0) {
      Add-Result 'bd' 'PASS' ("{0}; setup opencode --check ok" -f (($bv.Output -split "`n")[0]))
    } else {
      Add-Result 'bd' 'FAIL' ("version exit {0}; check exit {1}: {2}" -f $bv.ExitCode, $bc.ExitCode, $bc.Output)
    }
  } else {
    Add-Result 'bd' 'FAIL' 'bd not on PATH'
  }

  # 8. superpowers remote pin
  $lsr = Invoke-Cmd 'git' @('ls-remote', 'https://github.com/obra/superpowers.git', 'refs/tags/v7.1.0^{}') 45000
  $lsm = Invoke-Cmd 'git' @('ls-remote', 'https://github.com/obra/superpowers.git', 'refs/heads/main') 45000
  $installed = $null
  if ($oc) {
    $pl2 = Invoke-Cmd $oc @('plugin', 'list')
    if ($pl2.Output -match '(?m)^superpowers\s+(\S+)') { $installed = $Matches[1] }
  }
  if ($lsr.ExitCode -eq 0 -and $lsr.Output -match '^([0-9a-f]{40})') {
    $tagCommit = $Matches[1]
    $mainCommit = if ($lsm.ExitCode -eq 0 -and $lsm.Output -match '^([0-9a-f]{40})') { $Matches[1] } else { $null }
    $pinShort = $tagCommit.Substring(0, 7)
    $detail = "installed=$installed pin(v7.1.0)=$pinShort"
    if ($mainCommit -and $mainCommit.Substring(0, 7) -ne $pinShort) { $detail += " upstream-main=$($mainCommit.Substring(0,7))" }
    if ($installed -and $installed.StartsWith($pinShort)) { Add-Result 'superpowers-remote' 'PASS' $detail }
    else { Add-Result 'superpowers-remote' 'WARN' $detail }
  } else {
    Add-Result 'superpowers-remote' 'WARN' ('git ls-remote failed: ' + $lsr.Output)
  }

  # 9. docs/ai/STATE.md freshness
  $statePath = Join-Path $projectRoot 'docs\ai\STATE.md'
  if (Test-Path $statePath) {
    $stateText = Get-Content $statePath -Raw
    if ($stateText -match '(?m)^(?:Son g[üu]ncellen?me|Last updated)\s*:\s*(\d{4}-\d{2}-\d{2})') {
      $updated = [datetime]::ParseExact($Matches[1], 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
      $days = [int]((Get-Date).Date - $updated.Date).TotalDays
      if ($days -gt 14) { Add-Result 'STATE.md' 'WARN' ("stale: {0} days old ({1})" -f $days, $Matches[1]) }
      else { Add-Result 'STATE.md' 'PASS' ("updated {0} ({1} days ago)" -f $Matches[1], $days) }
    } else {
      Add-Result 'STATE.md' 'WARN' 'no Last updated / Son guncelleme date found'
    }
  } else {
    Add-Result 'STATE.md' 'WARN' ("missing: {0}" -f $statePath)
  }

  # 10. AGENTS.md size
  $agentsPath = Join-Path $projectRoot 'AGENTS.md'
  if (Test-Path $agentsPath) {
    $lines = (Get-Content $agentsPath).Count
    if ($lines -gt 150) { Add-Result 'AGENTS.md' 'WARN' ("{0} lines (>150 budget)" -f $lines) }
    else { Add-Result 'AGENTS.md' 'PASS' ("{0} lines" -f $lines) }
  } else {
    Add-Result 'AGENTS.md' 'WARN' 'missing'
  }

  # 11. anti-loop-v2 unit tests
  $testFile = Join-Path $configDir 'plugins\anti-loop-v2\test.mjs'
  if ((Test-Path $testFile) -and (Get-ToolPath 'node')) {
    $t = Invoke-Cmd 'node' @('--test', $testFile) 60000
    if ($t.ExitCode -eq 0) {
      $passLine = ($t.Output -split "`n" | Where-Object { $_ -match 'pass\s+\d+' } | Select-Object -First 1)
      Add-Result 'anti-loop-v2 tests' 'PASS' ($(if ($passLine) { $passLine.Trim() } else { 'passed' }))
    } else {
      Add-Result 'anti-loop-v2 tests' 'FAIL' ("exit {0}" -f $t.ExitCode)
    }
  } else {
    Add-Result 'anti-loop-v2 tests' 'FAIL' ("missing test file: {0}" -f $testFile)
  }

  # 12. custom project skills
  $skills = @('evidence-first-verifier', 'repo-map-navigator', 'cross-platform-qa', 'memory-sync', 'stack-maintenance-audit')
  $missingSkills = @($skills | Where-Object { -not (Test-Path (Join-Path $projectRoot (".opencode\skills\" + $_ + "\SKILL.md"))) })
  if ($missingSkills.Count -eq 0) { Add-Result 'project-skills' 'PASS' ($skills -join ', ') }
  else { Add-Result 'project-skills' 'FAIL' ('missing: ' + ($missingSkills -join ', ')) }
}

function Show-Summary {
  $pass = @($script:Results | Where-Object { $_.Status -eq 'PASS' }).Count
  $warn = @($script:Results | Where-Object { $_.Status -eq 'WARN' }).Count
  $fail = @($script:Results | Where-Object { $_.Status -eq 'FAIL' }).Count
  Write-Host ""
  Write-Host ("Summary: {0} PASS, {1} WARN, {2} FAIL" -f $pass, $warn, $fail)
  return $fail
}

function Invoke-Apply {
  Write-Host "APPLY MODE: backs up ~/.config/opencode, then updates plugins/tools and reruns smoke checks."
  $answer = Read-Host "Type APPLY to continue"
  if ($answer -ne 'APPLY') {
    Write-Host "Aborted (no changes)."
    exit 1
  }

  $configDir = Join-Path $env:USERPROFILE '.config\opencode'
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $backupDir = Join-Path $env:USERPROFILE ('.config\opencode.bak.' + $stamp)
  Copy-Item $configDir $backupDir -Recurse -Force
  Write-Host "Backup created: $backupDir"

  $oc = Get-OpenCodeCli
  $steps = @()
  if ($oc) { $steps += @{ Name = 'opencode plugins'; Action = { & $oc plugin update 2>&1 | Out-Host } } }
  if (Get-ToolPath 'uv') {
    $steps += @{ Name = 'uv tools'; Action = { & uv tool upgrade --all 2>&1 | Out-Host } }
  }
  $winget = Get-ToolPath 'winget'
  if (-not $winget) {
    $wingetCandidate = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\winget.exe'
    if (Test-Path $wingetCandidate) { $winget = $wingetCandidate }
  }
  if ($winget) {
    foreach ($id in @('rtk-ai.rtk', 'GasTownHall.Beads', 'ast-grep.ast-grep', 'astral-sh.uv')) {
      $pkg = $id
      $steps += @{
        Name = "winget $pkg"
        Action = { & $winget upgrade --id $pkg -e --silent --accept-source-agreements --accept-package-agreements --disable-interactivity 2>&1 | Out-Host }
      }
    }
  }
  if (Get-ToolPath 'codebase-memory-mcp') {
    $steps += @{ Name = 'codebase-memory-mcp'; Action = { & codebase-memory-mcp update -y 2>&1 | Out-Host } }
  }
  $steps += @{
    Name = 'refresh ~/.local/bin shims'
    Action = {
      # The OpenCode service may keep a stale PATH; refresh copies it can resolve.
      $binDir = Join-Path $env:USERPROFILE '.local\bin'
      New-Item -ItemType Directory -Force -Path $binDir | Out-Null
      foreach ($name in @('rtk', 'uv', 'uvx')) {
        $src = Get-ToolPath $name
        $dest = Join-Path $binDir ($name + '.exe')
        if ($src -and ($src -match '\.exe$') -and ($src -ne $dest)) {
          Copy-Item $src $dest -Force
          Write-Host "Refreshed $name.exe"
        }
      }
    }
  }

  foreach ($step in $steps) {
    Write-Host ""
    Write-Host ("--- {0} ---" -f $step.Name)
    try { & $step.Action } catch { Write-Host ("WARN: {0}: {1}" -f $step.Name, $_.Exception.Message) -ForegroundColor Yellow }
  }

  Write-Host ""
  Write-Host "=== Post-update smoke checks ==="
  Invoke-StackChecks
  $failCount = Show-Summary
  if ($failCount -gt 0) {
    Write-Host ""
    Write-Host "One or more checks FAILED. Restore the configuration backup with:" -ForegroundColor Red
    Write-Host ("  Remove-Item `"{0}`" -Recurse -Force`n  Copy-Item `"{1}`" `"{0}`" -Recurse -Force" -f $configDir, $backupDir)
    if ($oc) { Write-Host ("  `"{0}`" service restart" -f $oc) }
    Write-Host "For pinned plugins, restore the previous pin in opencode.json manually if it was changed."
    exit 1
  }
  Write-Host "Apply finished; smoke checks have no FAIL."
  exit 0
}

if ($Apply) {
  Invoke-Apply
} else {
  Write-Host "OpenCode stack health check (read-only)"
  Write-Host "Project: $(Get-ProjectRoot)"
  Write-Host ""
  Invoke-StackChecks
  $failCount = Show-Summary
  if ($failCount -gt 0) { exit 1 }
  exit 0
}
