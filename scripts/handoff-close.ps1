[CmdletBinding()]
param(
    [switch]$SkipTests,
    [switch]$SkipMarkdown,
    [switch]$KeepSupabase
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

function Write-Step {
    param([string]$Message)
    Write-Output "==> $Message"
}

function Resolve-Pnpm {
    $command = Get-Command pnpm -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }

    $npmBin = Join-Path $env:APPDATA 'npm'
    $fallback = Join-Path $npmBin 'pnpm.cmd'
    if (Test-Path -LiteralPath $fallback) {
        $env:Path = $npmBin + ';' + $env:Path
        return $fallback
    }

    throw 'pnpm bulunamadi.'
}

function Invoke-NativeCapture {
    param([scriptblock]$Action)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'SilentlyContinue'
    try {
        $output = & $Action 2>&1
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previous
    }

    $normalized = @($output | ForEach-Object { $_.ToString() })
    return [pscustomobject]@{
        ExitCode = $code
        Output = $normalized
    }
}

function Invoke-Gate {
    param([string]$Name, [scriptblock]$Action)
    Write-Step $Name
    $result = Invoke-NativeCapture -Action $Action
    $result.Output | ForEach-Object { Write-Output $_ }
    if ($result.ExitCode -ne 0) {
        throw "$Name basarisiz (exit $($result.ExitCode))."
    }
}

$pnpm = $null
$exitCode = 0

try {
    if (-not (Test-Path -LiteralPath (Join-Path (Get-Location) '.git'))) {
        throw 'Bu betik MindLoom Git calisma agacinda calistirilmali.'
    }

    $pnpm = Resolve-Pnpm

    if (-not $env:NEXT_PUBLIC_SUPABASE_URL) {
        $env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
    }
    if (-not $env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        $env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'handoff-placeholder'
    }
    if (-not $env:EXPO_PUBLIC_SUPABASE_URL) {
        $env:EXPO_PUBLIC_SUPABASE_URL = $env:NEXT_PUBLIC_SUPABASE_URL
    }
    if (-not $env:EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        $env:EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = $env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    }

    if (-not $SkipTests) {
        Invoke-Gate -Name 'Lint' -Action { & $pnpm lint }
        Invoke-Gate -Name 'Typecheck' -Action { & $pnpm typecheck }
        Invoke-Gate -Name 'Test' -Action { & $pnpm test }
        Invoke-Gate -Name 'Build' -Action { & $pnpm build }
        Invoke-Gate -Name 'Mobile Android export' -Action {
            & $pnpm --filter @mindloom/mobile export:android
        }
        Invoke-Gate -Name 'SQL policy' -Action { & $pnpm verify:sql }
        Invoke-Gate -Name 'Production readiness' -Action { & $pnpm verify:production }
        Remove-Item -LiteralPath 'apps/mobile/dist-mobile-check' -Recurse -Force -ErrorAction SilentlyContinue
    }

    if (-not $SkipMarkdown) {
        Invoke-Gate -Name 'Markdown lint' -Action {
            & npx --yes markdownlint-cli@0.50.1 --config .markdownlint.json README.md AGENTS.md CLAUDE.md HANDOFF.md PROJECT_STATE.md docs/*.md .opencode/commands/*.md
        }
    }

    Write-Step 'Whitespace kontrolu'
    $diffCheck = Invoke-NativeCapture { & git diff --check }
    $diffCheck.Output | ForEach-Object { Write-Output $_ }
    if ($diffCheck.ExitCode -ne 0) {
        throw 'git diff --check whitespace hatasi buldu.'
    }

    Write-Step 'Devir kapisi'
    $porcelain = (& git status --porcelain) -join "`n"
    if ($porcelain.Trim()) {
        Write-Output 'HANDOFF_NOT_READY: Calisma agaci kirli; verify-handoff atlandi.'
        Write-Output $porcelain.Trim()
        $exitCode = 4
    } else {
        $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
        if ($branch -eq 'main') {
            Write-Output 'HANDOFF_NOT_READY: main uzerinde devir kapatilmaz; feature branch kullan.'
            $exitCode = 4
        } else {
            $verify = Invoke-NativeCapture {
                & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'verify-handoff.ps1')
            }
            $verify.Output | ForEach-Object { Write-Output $_ }
            if ($verify.ExitCode -ne 0) {
                Write-Output 'HANDOFF_NOT_READY: verify-handoff basarisiz.'
                $exitCode = 5
            }
        }
    }

    if (-not $KeepSupabase) {
        Write-Step 'Supabase durduruluyor'
        $stop = Invoke-NativeCapture { & $pnpm exec supabase stop --no-backup }
        $stop.Output | ForEach-Object { Write-Output $_ }
    } else {
        Write-Output 'SUPABASE_KEPT: -KeepSupabase kullanildi.'
    }

    if ($exitCode -eq 0) {
        Write-Output ''
        Write-Output 'HANDOFF_CLOSE_GATES_PASSED'
        Write-Output 'next=PROJECT_STATE guncelle, commit + push, PR ac, CI yesilse merge et, tag olustur.'
    } else {
        Write-Output ''
        Write-Output 'HANDOFF_CLOSE_GATES_DONE_NOT_READY'
    }

    exit $exitCode
} catch {
    Write-Output "HANDOFF_CLOSE_FAILED: $($_.Exception.Message)"
    exit 1
} finally {
    Pop-Location
}
