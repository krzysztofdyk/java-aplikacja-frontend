<#
.SYNOPSIS
  Stops the frontend, the backend and the test database. All data is kept.
.PARAMETER KeepDatabase
  Leave the container postgresTest running.
#>
param([switch]$KeepDatabase)
. (Join-Path $PSScriptRoot 'scripts\common.ps1')

function Stop-Service([string]$Name, [int]$Port) {
    Write-Step $Name
    $owner = Get-PortOwner $Port
    if (-not $owner) { Write-Info 'not running'; return }
    if (-not (Test-OwnProcess $owner)) { Write-Info "port $Port belongs to another program ($($owner.Name)), left alone"; return }
    Stop-Process -Id $owner.ProcessId -Force -Confirm:$false
    Write-Ok "stopped (process $($owner.ProcessId))"
}

Stop-Service 'Frontend' 5173
Stop-Service 'Backend' 8080
if (-not $KeepDatabase) {
    Write-Step "Database: container $Container"
    $state = Invoke-Native { docker inspect $Container --format '{{.State.Status}}' }
    if ($state -eq 'running') { Invoke-Native { docker stop $Container } | Out-Null; Write-Ok 'stopped, the data is kept' }
    else { Write-Info 'not running' }
}
