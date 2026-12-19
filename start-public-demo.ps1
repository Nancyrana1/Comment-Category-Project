# Starts the full-model CommentIQ backend on this PC, opens a public Cloudflare
# quick tunnel, and points the Vercel frontend at it.
#
# Usage (from anywhere):
#   .\start-public-demo.ps1
#
# Notes:
#   * The public URL changes every run; the script redeploys the frontend for you.
#   * The link only works while this PC is on and this script stays running.
#   * Requires: backend\.env, commentiq-frontend\.env, and a logged-in Vercel CLI.

param(
    [switch]$SkipFrontend,
    [int]$Port = 8000
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "commentiq-frontend"
$Tools = Join-Path $Root "tools"
$Cf = Join-Path $Tools "cloudflared.exe"
$Temp = Join-Path $env:TEMP "commentiq-demo"
New-Item -ItemType Directory -Force -Path $Temp | Out-Null

function Test-Backend {
    try {
        $r = Invoke-RestMethod "http://127.0.0.1:$Port/health" -TimeoutSec 3
        return $r.status -eq "ok"
    } catch {
        return $false
    }
}

if (-not (Test-Path (Join-Path $Backend ".env"))) {
    throw "Missing backend\.env (YOUTUBE_API_KEY, Clerk settings)."
}

if (-not (Test-Backend)) {
    Write-Host "Starting backend on port $Port..."
    $temp = Join-Path $env:TEMP "commentiq-demo"
    New-Item -ItemType Directory -Force -Path $temp | Out-Null
    $env:PYTHONIOENCODING = "utf-8"
    $env:TF_CPP_MIN_LOG_LEVEL = "2"
    $env:TOKENIZERS_PARALLELISM = "false"
    $env:CORS_ORIGINS = "*"
    $backend = Start-Process -FilePath (Join-Path $Backend "venv\Scripts\python.exe") `
        -ArgumentList "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "$Port" `
        -WorkingDirectory $Backend -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $temp "backend.out.log") `
        -RedirectStandardError (Join-Path $temp "backend.err.log") -PassThru
    $ok = $false
    for ($i = 0; $i -lt 90; $i++) {
        if (Test-Backend) { $ok = $true; break }
        Start-Sleep -Milliseconds 700
    }
    if (-not $ok) {
        throw "Backend did not become healthy. Check backend\.env and the venv."
    }
    Write-Host "Backend is healthy (PID $($backend.Id))."
} else {
    Write-Host "Backend already running on port $Port."
}

if (-not (Test-Path $Cf)) {
    New-Item -ItemType Directory -Force -Path $Tools | Out-Null
    Write-Host "Downloading cloudflared..."
    Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile $Cf -UseBasicParsing
}

$tunnelOut = Join-Path $Temp "tunnel.out.log"
$tunnelErr = Join-Path $Temp "tunnel.err.log"
Remove-Item $tunnelOut, $tunnelErr -ErrorAction SilentlyContinue
Write-Host "Opening public tunnel..."
$tunnel = Start-Process -FilePath $Cf -ArgumentList "tunnel", "--url", "http://127.0.0.1:$Port", "--no-autoupdate" `
    -RedirectStandardOutput $tunnelOut -RedirectStandardError $tunnelErr -WindowStyle Hidden -PassThru

$url = $null
for ($i = 0; $i -lt 90; $i++) {
    $content = (Get-Content $tunnelOut -Raw -ErrorAction SilentlyContinue) + (Get-Content $tunnelErr -Raw -ErrorAction SilentlyContinue)
    if ($content -match "https://[a-z0-9-]+\.trycloudflare\.com") {
        $url = $Matches[0]
        break
    }
    Start-Sleep -Milliseconds 1000
}
if (-not $url) { throw "Could not read the tunnel URL. See $tunnelErr." }
Write-Host "Tunnel URL: $url"

$healthy = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        $h = Invoke-RestMethod "$url/health" -TimeoutSec 10
        if ($h.status -eq "ok") { $healthy = $true; break }
    } catch { }
    Start-Sleep -Seconds 2
}
if (-not $healthy) { throw "Tunnel is up at $url but /health did not respond." }

if (-not $SkipFrontend) {
    $envFile = Join-Path $Frontend ".env"
    $clerkKey = $env:VITE_CLERK_PUBLISHABLE_KEY
    if (-not $clerkKey -and (Test-Path $envFile)) {
        Get-Content $envFile | ForEach-Object {
            if ($_ -match "^\s*VITE_CLERK_PUBLISHABLE_KEY\s*=\s*(.+)$") { $clerkKey = $Matches[1].Trim() }
        }
    }
    if (-not $clerkKey) { throw "Set VITE_CLERK_PUBLISHABLE_KEY or add it to commentiq-frontend\.env." }
    Write-Host "Redeploying the frontend to use $url ..."
    Push-Location $Frontend
    try {
        vercel --prod --yes --build-env "VITE_API_URL=$url" --build-env "VITE_CLERK_PUBLISHABLE_KEY=$clerkKey" | Out-Host
    } finally {
        Pop-Location
    }
    Write-Host "Public site: https://commentiq-frontend.vercel.app"
}

Write-Host "Done. Keep this PC awake while the demo is being reviewed."
Write-Host "Backend PID: $((Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess)  Tunnel PID: $($tunnel.Id)"
