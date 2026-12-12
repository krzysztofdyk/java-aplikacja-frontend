# Started in the background by start-app.ps1. Variables set here win over any .env file.
. (Join-Path $PSScriptRoot 'common.ps1')
Set-BackendEnvironment
Set-Location $Local
$java = Join-Path (Get-JavaHome) 'bin\java.exe'
$jar = Join-Path $Local 'backend.jar'
$log = Join-Path $Logs 'backend.log'
$ErrorActionPreference = 'Continue'
# cmd writes the log as it comes; PowerShell 5.1 would change its encoding.
cmd /c "`"`"$java`" -Xmx512m -Dfile.encoding=UTF-8 -jar `"$jar`" > `"$log`" 2>&1`""
