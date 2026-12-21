[CmdletBinding()]
param(
    [switch]$SkipSupabase,
    [switch]$SkipTests,
    [switch]$Device,
    [switch]$ForceEnv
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

    throw 'pnpm bulunamadi. `corepack enable` veya global pnpm kurulumu gerekli.'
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

function Assert-Command {
    param([string]$Name, [string]$Hint)
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name bulunamadi. $Hint"
    }
}

function Get-SupabaseStatus {
    param([string]$Pnpm)
    $result = Invoke-NativeCapture { & $Pnpm exec supabase status }
    $lines = $result.Output | ForEach-Object { $_.ToString() }
    if (-not $lines) {
        return $null
    }

    $jsonLine = $lines | Where-Object { $_.TrimStart().StartsWith('{') } | Select-Object -Last 1
    if (-not $jsonLine) {
        return $null
    }

    try {
        return $jsonLine | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Write-EnvFile {
    param(
        [string]$Path,
        [string[]]$Lines,
        [switch]$Force
    )

    if ((Test-Path -LiteralPath $Path) -and -not $Force) {
        return "korundu: $Path"
    }

    $absolutePath = Join-Path (Get-Location) $Path
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllLines($absolutePath, $Lines, $utf8)
    return "yazildi: $Path"
}

function Resolve-Adb {
    $command = Get-Command adb -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }

    $candidates = @()
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe')
    }
    if ($env:ANDROID_HOME) {
        $candidates += (Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe')
    }
    if ($env:ANDROID_SDK_ROOT) {
        $candidates += (Join-Path $env:ANDROID_SDK_ROOT 'platform-tools\adb.exe')
    }

    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            $adbDir = Split-Path -Parent $candidate
            $env:Path = $adbDir + ';' + $env:Path
            return $candidate
        }
    }

    throw 'adb bulunamadi. Android platform-tools kurup PATH e ekle.'
}

try {
    Write-Step 'On kosullar kontrol ediliyor'
    if (-not (Test-Path -LiteralPath (Join-Path (Get-Location) '.git'))) {
        throw 'Bu betik MindLoom Git calisma agacinda calistirilmali.'
    }

    Assert-Command -Name 'git' -Hint 'Git for Windows kur.'
    Assert-Command -Name 'gh' -Hint 'GitHub CLI kur ve gh auth login yap.'
    Assert-Command -Name 'node' -Hint 'Node.js 22 LTS veya uzeri kur.'

    $pnpm = Resolve-Pnpm
    $nodeMajor = [int]((& node --version).TrimStart('v').Split('.')[0])
    if ($nodeMajor -lt 22) {
        throw "Node.js 22+ gerekli; mevcut major: $nodeMajor"
    }

    $ghAuth = Invoke-NativeCapture { & gh auth status }
    if ($ghAuth.ExitCode -ne 0) {
        throw 'GitHub CLI oturumu yok. `gh auth login` calistir.'
    }

    if (-not $SkipSupabase) {
        Assert-Command -Name 'docker' -Hint 'Docker Desktop kur ve baslat.'
        $dockerInfo = Invoke-NativeCapture { & docker info }
        if ($dockerInfo.ExitCode -ne 0) {
            throw 'Docker Engine calismiyor. Docker Desktop baslat.'
        }
    }

    Write-Step 'Git durumu kontrol ediliyor'
    $porcelain = (& git status --porcelain) -join "`n"
    if ($porcelain.Trim()) {
        Write-Output 'DIRTY_TREE: Calisma agaci kirli. Once degisiklikleri incele/commit et.'
        Write-Output $porcelain.Trim()
        exit 2
    }

    & git fetch --tags origin
    if ($LASTEXITCODE -ne 0) {
        throw 'git fetch origin basarisiz. Ag ve GitHub oturumunu kontrol et.'
    }

    $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
    $upstream = $null
    try {
        $upstream = (& git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>$null).Trim()
    } catch {
        $upstream = $null
    }

    if ($branch -eq 'main' -or $upstream) {
        & git pull --ff-only
        if ($LASTEXITCODE -ne 0) {
            throw 'git pull --ff-only basarisiz. Dallar ayrik; zorla birlestirme yapma.'
        }
    } else {
        Write-Output "UPSTREAM_YOK: $branch icin upstream yok; pull atlandi."
    }

    Write-Step 'Bagimliliklar kuruluyor'
    $install = Invoke-NativeCapture { & $pnpm install --frozen-lockfile }
    $install.Output | ForEach-Object { Write-Output $_ }
    if ($install.ExitCode -ne 0) {
        throw 'pnpm install --frozen-lockfile basarisiz.'
    }

    $envFiles = @()

    if (-not $SkipSupabase) {
        Write-Step 'Supabase durumu kontrol ediliyor'
        $status = Get-SupabaseStatus -Pnpm $pnpm
        if (-not $status -or -not $status.API_URL) {
            Write-Step 'Supabase baslatiliyor'
            $start = Invoke-NativeCapture { & $pnpm exec supabase start }
            $start.Output | ForEach-Object { Write-Output $_ }
            if ($start.ExitCode -ne 0) {
                throw 'Supabase baslatilamadi. Port cakismasi icin `supabase stop --no-backup` dene.'
            }
            $status = Get-SupabaseStatus -Pnpm $pnpm
        }

        if (-not $status -or -not $status.API_URL -or -not $status.PUBLISHABLE_KEY) {
            throw 'Supabase durumu okunamadi (API_URL/PUBLISHABLE_KEY yok).'
        }

        $vaultUnlockSecretBytes = New-Object byte[] 32
        [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($vaultUnlockSecretBytes)
        $vaultUnlockSecret = [Convert]::ToBase64String($vaultUnlockSecretBytes)

        Write-Step 'Uygulama env dosyalari hazirlaniyor'
        $envFiles += Write-EnvFile -Path 'apps/web/.env.local' -Lines @(
            "NEXT_PUBLIC_SUPABASE_URL=$($status.API_URL)",
            "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$($status.PUBLISHABLE_KEY)",
            "SUPABASE_SERVICE_ROLE_KEY=$($status.SERVICE_ROLE_KEY)",
            "VAULT_UNLOCK_SECRET=$vaultUnlockSecret"
        ) -Force:$ForceEnv

        $envFiles += Write-EnvFile -Path 'apps/mobile/.env.local' -Lines @(
            "EXPO_PUBLIC_SUPABASE_URL=$($status.API_URL)",
            "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$($status.PUBLISHABLE_KEY)"
        ) -Force:$ForceEnv

        if (-not $SkipTests) {
            Write-Step 'Supabase pgTAP testleri calisiyor'
            $pgtap = Invoke-NativeCapture { & $pnpm exec supabase test db }
            $pgtap.Output | ForEach-Object { Write-Output $_ }
            if ($pgtap.ExitCode -ne 0) {
                throw 'Supabase pgTAP testleri basarisiz.'
            }

            $smoke = Invoke-NativeCapture {
                & $pnpm exec supabase test db 'supabase/checks/rls_and_schema_smoke_test.sql'
            }
            $smoke.Output | ForEach-Object { Write-Output $_ }
            if ($smoke.ExitCode -ne 0) {
                throw 'Schema smoke testi basarisiz.'
            }
        }
    } else {
        Write-Output 'SUPABASE_SKIPPED: -SkipSupabase kullanildi.'
    }

    if ($Device) {
        Write-Step 'Cihaz kontrol ediliyor'
        $adb = Resolve-Adb
        $devices = & $adb devices
        if ($devices -match 'unauthorized') {
            Write-Output 'DEVICE_UNAUTHORIZED: Telefonda Allow USB debugging onayini ver.'
            exit 3
        }

        $connected = $devices | Where-Object { $_ -match '\sdevice\s*$' } | Select-Object -First 1
        if (-not $connected) {
            Write-Output 'DEVICE_NOT_CONNECTED: USB hata ayiklamali bir cihaz bagla.'
            exit 3
        }

        & $adb reverse tcp:54321 tcp:54321 | Out-Null
        & $adb reverse tcp:54324 tcp:54324 | Out-Null
        & $adb reverse tcp:8081 tcp:8081 | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw 'adb reverse kurulamadi.'
        }

        $model = (& $adb shell getprop ro.product.model).Trim()
        $android = (& $adb shell getprop ro.build.version.release).Trim()
        Write-Output "DEVICE_READY: $model (Android $android)"
        Write-Output 'Metro icin: pnpm --filter @mindloom/mobile exec expo start --localhost --port 8081'
        Write-Output 'Expo Go URL: exp://127.0.0.1:8081'
    }

    Write-Output ''
    Write-Output 'HANDOFF_OPEN_COMPLETE'
    Write-Output "branch=$branch"
    if ($envFiles.Count -gt 0) {
        $envFiles | ForEach-Object { Write-Output "env=$_" }
    }
    Write-Output 'next=PROJECT_STATE.md oku ve siradaki atomik adima gec.'
    exit 0
} catch {
    Write-Output "HANDOFF_OPEN_FAILED: $($_.Exception.Message)"
    exit 1
} finally {
    Pop-Location
}
