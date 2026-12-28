$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$next = Join-Path $frontend "node_modules/next/dist/bin/next"
$python = Join-Path $backend ".venv/Scripts/python.exe"
if (!(Test-Path $python)) { throw "Python environment missing. Run .\setup.ps1 first." }
if (!(Test-Path $next)) { throw "Frontend dependencies missing. Run .\setup.ps1 first." }
& $python -c "import fastapi, uvicorn, httpx, pydantic"
if ($LASTEXITCODE -ne 0) { throw "Backend dependencies missing. Run .\setup.ps1 first." }
$node = (Get-Command node -ErrorAction Stop).Source
function Get-SchemeSaathiPort([int]$preferred) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $preferred)
    try {
        $listener.Start()
        return $preferred
    } catch [System.Net.Sockets.SocketException] {
        $listener.Stop()
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
        $listener.Start()
        return $listener.LocalEndpoint.Port
    } finally {
        $listener.Stop()
    }
}
$apiPort = Get-SchemeSaathiPort 8000
$webPort = Get-SchemeSaathiPort 3000
if ($webPort -eq $apiPort) { $webPort = Get-SchemeSaathiPort 3000 }
$previousApiUrl = $env:API_INTERNAL_URL
$env:API_INTERNAL_URL = "http://127.0.0.1:$apiPort"
$logs = Join-Path $root ("logs/" + (Get-Date -Format "yyyyMMdd-HHmmss") + "-" + $PID)
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$apiProcess = $null
$webProcess = $null
try {
    $apiProcess = Start-Process -FilePath $python -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port $apiPort" -WorkingDirectory $backend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "api.log") -RedirectStandardError (Join-Path $logs "api-error.log") -PassThru
    $webProcess = Start-Process -FilePath $node -ArgumentList "node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port $webPort" -WorkingDirectory $frontend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "web.log") -RedirectStandardError (Join-Path $logs "web-error.log") -PassThru
    $ready = $false
    $deadline = (Get-Date).AddSeconds(120)
    Write-Host "Starting SchemeSaathi..."
    while ((Get-Date) -lt $deadline) {
        $apiProcess.Refresh()
        $webProcess.Refresh()
        if ($apiProcess.HasExited -or $webProcess.HasExited) { break }
        try {
            $health = Invoke-RestMethod "http://127.0.0.1:$apiPort/health" -TimeoutSec 3
            $headers = @{ "X-Session-Id" = "startup-check" }
            $web = Invoke-RestMethod "http://127.0.0.1:$webPort/backend-api/schemes" -Headers $headers -TimeoutSec 8
            if ($health.data.status -eq "ok" -and $null -ne $web.data) { $ready = $true; break }
        } catch { Start-Sleep -Seconds 2 }
    }
    if (!$ready) { throw "Servers did not become ready. Check the logs in $logs." }
    Write-Host "Open http://localhost:$webPort. Press Ctrl+C to stop the app."
    while (!$apiProcess.HasExited -and !$webProcess.HasExited) { Start-Sleep -Seconds 1 }
    Write-Host "A server stopped. Check $logs"
} finally {
    foreach ($process in @($webProcess, $apiProcess)) {
        if ($null -ne $process) {
            $process.Refresh()
            if (!$process.HasExited) {
                # Stop the process tree started by this script, including Next.js workers.
                & taskkill.exe /PID $process.Id /T /F 2>&1 | Out-Null
            }
        }
    }
    $env:API_INTERNAL_URL = $previousApiUrl
}
