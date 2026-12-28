$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$python = Join-Path $backend ".venv/Scripts/python.exe"
if (!(Test-Path $python)) {
    $basePython = (Get-Command python -ErrorAction Stop).Source
    & $basePython -m venv (Join-Path $backend ".venv")
    if ($LASTEXITCODE -ne 0) { throw "Could not create the Python environment." }
}
& $python -m pip install -r (Join-Path $backend "requirements.txt")
if ($LASTEXITCODE -ne 0) { throw "Python dependency installation failed. Check your internet connection and retry." }
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
Push-Location $frontend
try {
    & $npm install
    if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }
} finally { Pop-Location }
Write-Host "Setup complete. Run .\start.ps1"
