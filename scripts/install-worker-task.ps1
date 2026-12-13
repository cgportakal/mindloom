<#
.SYNOPSIS
  MindLoom arka plan iscilerini Windows Task Scheduler'a kaydeder.

.DESCRIPTION
  Her dakika `node scripts/workers.mjs --once` calistirir; ai, media, embed ve
  reminder push islerini sirayla tetikler. Next.js sunucusu (web dev/prod) ve
  yerel Supabase calisiyor olmalidir.

.PARAMETER IntervalMinutes
  Tekrar araligi (varsayilan 1).

.PARAMETER TaskName
  Gosterilecek gorev adi (varsayilan "MindLoom Workers").

.PARAMETER Remove
  Kayitli gorevi kaldirir.
#>
param(
  [int]$IntervalMinutes = 1,
  [string]$TaskName = 'MindLoom Workers',
  [switch]$Remove
)

$ErrorActionPreference = 'Stop'

if ($Remove) {
  schtasks /Delete /TN $TaskName /F | Out-Null
  Write-Host "Gorev kaldirildi: $TaskName"
  exit 0
}

$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$node = (Get-Command node).Source

$argument = "`"$repo\scripts\workers.mjs`" --once"
$action = New-ScheduledTaskAction -Execute $node -Argument $argument -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) `
  -RepetitionDuration (New-TimeSpan -Days 3650)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries `
  -AllowStartIfOnBatteries -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger `
  -Settings $settings -Description 'MindLoom AI/medya/embedding iscileri ve hatirlatici push' -Force | Out-Null

Write-Host "Gorev kaydedildi: $TaskName (her $IntervalMinutes dk, --once)"
Write-Host "Kaldirmak icin: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/install-worker-task.ps1 -Remove"
