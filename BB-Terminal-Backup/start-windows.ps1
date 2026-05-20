# BB-Terminal Windows Launcher
# Run from the BB-Terminal folder: .\start-windows.ps1
# Or right-click → "Run with PowerShell"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

function Write-Step { param($msg) Write-Host "▸ $msg" -ForegroundColor Yellow }
function Write-Ok   { param($msg) Write-Host "✓ $msg" -ForegroundColor Green }
function Write-Fail { param($msg) Write-Host "✗ $msg" -ForegroundColor Red; exit 1 }

# ── 1. One-time setup ──────────────────────────────────────────────────────────
if (-not (Test-Path ".venv\Scripts\openbb-api.exe")) {
    Write-Step "First-time setup — this takes ~3 minutes"

    # Find Python (prefer 3.12, fall back to any available)
    $py = $null
    foreach ($cand in @("py -3.12", "py -3.11", "py -3.10", "py -3.13", "python")) {
        try {
            $ver = & cmd /c "$cand --version" 2>&1
            if ($LASTEXITCODE -eq 0) { $py = $cand; break }
        } catch {}
    }
    if (-not $py) { Write-Fail "Python not found. Install from python.org then re-run." }
    Write-Ok "Using: $py ($ver)"

    Write-Step "Creating virtual environment (.venv)"
    & cmd /c "$py -m venv .venv"

    Write-Step "Installing OpenBB (grab a coffee...)"
    & .venv\Scripts\pip install --upgrade pip wheel --quiet
    & .venv\Scripts\pip install "openbb[all]" --quiet
    Write-Ok "OpenBB installed"
}

# ── 2. Check port helpers ──────────────────────────────────────────────────────
function Port-InUse { param($port)
    $conn = netstat -an | Select-String ":$port\s+.*LISTENING"
    return ($null -ne $conn)
}

$API_PORT = 6900
$UI_PORT  = 5173

# ── 3. Backend ─────────────────────────────────────────────────────────────────
if (Port-InUse $API_PORT) {
    Write-Ok "OpenBB API already running on :$API_PORT"
} else {
    Write-Step "Starting OpenBB API on :$API_PORT"
    Start-Process powershell -ArgumentList "-NoExit", "-Command",
        "Set-Location '$Root'; Write-Host 'OpenBB API — http://127.0.0.1:$API_PORT' -ForegroundColor Yellow; .venv\Scripts\openbb-api --host 127.0.0.1 --port $API_PORT"
    Write-Step "Waiting for API to come up..."
    $ready = $false
    for ($i = 1; $i -le 60; $i++) {
        Start-Sleep 1
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$API_PORT/openapi.json" -TimeoutSec 2 -UseBasicParsing
            if ($r.StatusCode -eq 200) { $ready = $true; break }
        } catch {}
        Write-Host "  ." -NoNewline
    }
    if ($ready) { Write-Host ""; Write-Ok "API is up" }
    else { Write-Host ""; Write-Fail "API didn't respond in 60s. Check the API window for errors." }
}

# ── 4. Frontend ────────────────────────────────────────────────────────────────
if (Port-InUse $UI_PORT) {
    Write-Ok "UI dev server already running on :$UI_PORT"
} else {
    Write-Step "Starting Vite dev server on :$UI_PORT"
    Start-Process powershell -ArgumentList "-NoExit", "-Command",
        "Set-Location '$Root\app'; Write-Host 'BB-Terminal UI — http://localhost:$UI_PORT' -ForegroundColor Yellow; npm run dev"
    Write-Step "Waiting for UI..."
    $ready = $false
    for ($i = 1; $i -le 30; $i++) {
        Start-Sleep 1
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$UI_PORT/" -TimeoutSec 2 -UseBasicParsing
            if ($r.StatusCode -eq 200) { $ready = $true; break }
        } catch {}
        Write-Host "  ." -NoNewline
    }
    if ($ready) { Write-Host ""; Write-Ok "UI is up" }
    else { Write-Host ""; Write-Fail "UI didn't respond in 30s. Check the UI window for errors." }
}

# ── 5. Open browser ────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
Write-Host "  BB-Terminal is live!" -ForegroundColor Yellow
Write-Host "  UI:       http://localhost:$UI_PORT" -ForegroundColor Yellow
Write-Host "  API docs: http://localhost:$API_PORT/docs" -ForegroundColor DarkGray
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
Start-Process "http://localhost:$UI_PORT"
