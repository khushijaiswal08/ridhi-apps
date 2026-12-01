# BUTTON 1 - Check locally.
# Rebuilds both pages from src/, builds the test copy (saving off) and serves it on this computer.
# Nothing is saved to GitHub and nothing goes online.
# The server runs in THIS terminal (foreground): Ctrl+C stops it. It is never started hidden or in the background.
# If port 8080 is already taken by an old server of ours (node running a serve.js), only that process is stopped first;
# anything else on 8080 is left alone and the script says so.
# (-Foreground is still accepted from older shortcuts; it changes nothing - foreground is the only way now.)
param([switch]$Foreground)
$ErrorActionPreference = 'Continue'   # each step's exit code decides
Set-Location (Join-Path $PSScriptRoot '..')

Write-Host "`n== 1/3  Rebuilding the pages from src/ ==" -ForegroundColor Cyan
node Replenish-App/tests/assemble.js
if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: the factory ERP page could not be rebuilt (see above)." -ForegroundColor Red; exit 1 }
node Replenish-App/tests/assemble.js --root Pricing-App
if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: the Sellora page could not be rebuilt (see above)." -ForegroundColor Red; exit 1 }

Write-Host "`n== 2/3  Building the test copy (saving off) ==" -ForegroundColor Cyan
node Replenish-App/tests/build-test-erp.js
if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: the test copy could not be built (see above)." -ForegroundColor Red; exit 1 }

Write-Host "`n== 3/3  Serving it on this computer ==" -ForegroundColor Cyan

# --- port 8080: who is listening? ---
$owners = @()
try {
  $owners = @(Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique)
} catch {
  # No Get-NetTCPConnection (or nothing listening): read netstat's LISTENING lines for :8080.
  $owners = @(netstat -ano -p tcp | Select-String -Pattern '^\s*TCP\s+\S+:8080\s+\S+\s+LISTENING\s+(\d+)\s*$' |
    ForEach-Object { [int]$_.Matches[0].Groups[1].Value } | Select-Object -Unique)
}
$stopped = 0
foreach ($procId in $owners) {
  if ($procId -le 4 -or $procId -eq $PID) { continue }   # never the system, never this window
  $cmd = ''
  try { $cmd = [string](Get-CimInstance Win32_Process -Filter "ProcessId=$procId" -ErrorAction Stop).CommandLine } catch { $cmd = '' }
  $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
  $name = if ($proc) { $proc.ProcessName } else { '?' }
  # ours = node running a serve.js (tools/serve.js, or the checker's serve.js beside the repo)
  if ($name -eq 'node' -and $cmd -match 'serve\.js') {
    Write-Host "Port 8080 is used by an old local server of ours (PID $procId) - stopping it." -ForegroundColor Yellow
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    $stopped++
  } else {
    Write-Host "Port 8080 is used by another program: $name (PID $procId). It is not our server, so it is left alone." -ForegroundColor Red
    Write-Host "Close that program (or free port 8080), then press button 1 again." -ForegroundColor Red
    exit 1
  }
}
if ($stopped) { Start-Sleep -Milliseconds 500 }

Write-Host "Factory ERP: http://localhost:8080/replenish/"
Write-Host "Sellora:     http://localhost:8080/sellora/"
Write-Host "Change a file in src/? Stop the server (Ctrl+C), press button 1 again, then reload the page." -ForegroundColor Yellow
Start-Process 'http://localhost:8080/replenish/'
# serve.js prints "Press Ctrl+C to stop the server" as its last line once it is listening
try {
  node tools/serve.js 8080
} finally {
  Write-Host "Server stopped" -ForegroundColor Cyan
}
