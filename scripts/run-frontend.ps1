# Started in the background by start-app.ps1.
. (Join-Path $PSScriptRoot 'common.ps1')
Set-Location $Root
$node = Get-NodeExe
$vite = Join-Path $Root 'node_modules\vite\bin\vite.js'
$log = Join-Path $Logs 'frontend.log'
$env:NO_COLOR = '1'
$ErrorActionPreference = 'Continue'
cmd /c "`"`"$node`" `"$vite`" > `"$log`" 2>&1`""
