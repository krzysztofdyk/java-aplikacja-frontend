# Shared by start-app.ps1 and stop-app.ps1. Keep this file ASCII: Windows PowerShell 5.1 reads it in the system code page.
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$Local = Join-Path $Root '.local'
$Logs = Join-Path $Local 'logs'
$Settings = Join-Path $Local 'backend.env'
$Container = 'postgresTest'
$DatabaseSchema = 'app_local'
# The only database the application may use. It is written here on purpose, not read from any file.
$DatabaseUrl = "jdbc:postgresql://127.0.0.1:5433/facebook_test?currentSchema=$DatabaseSchema&ApplicationName=facebook-local"
$DatabaseUser = 'facebook_test'
$BackendUrl = 'http://localhost:8080'
$FrontendUrl = 'http://localhost:5173'

function Write-Step([string]$Text) { Write-Host "`n==> $Text" -ForegroundColor Cyan }
function Write-Ok([string]$Text) { Write-Host "    OK  $Text" -ForegroundColor Green }
function Write-Info([string]$Text) { Write-Host "    $Text" }

# Runs a program whose messages on stderr are not errors; check $LASTEXITCODE afterwards.
function Invoke-Native([scriptblock]$Command) {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $Command 2>$null } finally { $ErrorActionPreference = $previous }
}

function Read-KeyValueFile([string]$Path) {
    $values = @{}
    foreach ($line in Get-Content $Path) {
        if ($line -match '^\s*([A-Z_]+)=(.*)$') { $values[$Matches[1]] = $Matches[2].Trim() }
    }
    return $values
}

function Get-PortOwner([int]$Port) {
    $connection = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($connection) { return Get-CimInstance Win32_Process -Filter "ProcessId=$($connection.OwningProcess)" }
}

# True only for processes started from this project, so that nothing else is ever stopped.
function Test-OwnProcess($Process) {
    return $Process -and $Process.CommandLine -and
        $Process.CommandLine.ToLower().Replace('/', '\').Contains($Root.ToLower() + '\')
}

# Started through WMI, the process does not belong to this console and keeps running after it is closed.
function Start-Detached([string]$CommandLine) {
    $startup = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }
    $result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = $CommandLine; CurrentDirectory = $Root; ProcessStartupInformation = $startup }
    if ($result.ReturnValue -ne 0) { throw "Windows could not start the process (code $($result.ReturnValue))." }
    return $result.ProcessId
}

function Test-Http([string]$Url, [int[]]$Codes) {
    try { $code = [int](Invoke-WebRequest $Url -UseBasicParsing -TimeoutSec 3).StatusCode }
    catch { if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode } else { return $false } }
    return $Codes -contains $code
}

function Wait-Until([scriptblock]$Check, [int]$Seconds, [string]$Failure) {
    $end = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $end) {
        if (& $Check) { return }
        Start-Sleep -Milliseconds 700
    }
    throw $Failure
}

function Get-JavaHome {
    $found = Get-ChildItem (Join-Path $env:USERPROFILE '.jdks') -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '-11\.' } | Sort-Object Name -Descending | Select-Object -First 1
    if ($found) { return $found.FullName }
    if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) { return $env:JAVA_HOME }
    throw 'Java 11 was not found. Install it or set JAVA_HOME.'
}

function Get-NodeExe {
    $portable = Join-Path $Root '.tools\node\node.exe'
    if (Test-Path $portable) { return $portable }
    $system = Get-Command node -ErrorAction SilentlyContinue
    if ($system -and [int]((& $system.Source -v).TrimStart('v').Split('.')[0]) -ge 22) { return $system.Source }
    throw 'Node.js 22 or newer was not found. Unpack it to .tools\node or install it from https://nodejs.org.'
}

# Only for the backend: its process inherits these variables, and they win over any .env file.
function Set-BackendEnvironment {
    $values = Read-KeyValueFile $Settings
    $env:DB_URL = $DatabaseUrl
    $env:DB_USERNAME = $DatabaseUser
    $env:DB_PASSWORD = $values['DB_PASSWORD']
    $env:JWT_SECRET = $values['JWT_SECRET']
    # The application requires these two, but sends no mail. These are not real credentials.
    $env:MAIL_USERNAME = 'local@example.com'
    $env:MAIL_PASSWORD = 'not-used-locally'
    $env:CORS_ALLOWED_ORIGINS = $FrontendUrl
    $env:FILES_DIR = (Join-Path $Local 'files').Replace('\', '/')
    $env:SWAGGER_ENABLED = 'true'
    # Reachable only from this computer.
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:SERVER_PORT = '8080'
}
