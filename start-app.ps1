<#
.SYNOPSIS
  Starts the test database, the backend and the frontend, then opens Chrome.
.DESCRIPTION
  Safe to run again: a service that already works is left alone. Uses only the container postgresTest
  (127.0.0.1:5433, database facebook_test). The container postgresDB is never touched.
.PARAMETER BackendPath
  Folder of the Java project.
.PARAMETER NoBrowser
  Do not open Chrome.
#>
param(
    [string]$BackendPath = (Join-Path $PSScriptRoot '..\facebook\facebook'),
    [switch]$NoBrowser
)
. (Join-Path $PSScriptRoot 'scripts\common.ps1')

function New-Secret([int]$Bytes) {
    $data = New-Object byte[] $Bytes
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    $generator.GetBytes($data); $generator.Dispose()
    return [Convert]::ToBase64String($data)
}

function Invoke-Sql([string]$Sql) {
    $answer = Invoke-Native { docker exec $Container psql -U $DatabaseUser -d facebook_test -v ON_ERROR_STOP=1 -Atc $Sql }
    if ($LASTEXITCODE -ne 0) { throw 'The test database refused a command.' }
    return $answer
}

function Start-Database {
    Write-Step "Database: container $Container"
    Invoke-Native { docker info } | Out-Null
    if ($LASTEXITCODE -ne 0) {
        $desktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
        if (-not (Test-Path $desktop)) { throw 'Docker is not running. Start it and try again.' }
        Write-Info 'Docker is not running. Starting Docker Desktop (it may take two minutes)...'
        Start-Process $desktop
        Wait-Until { Invoke-Native { docker info } | Out-Null; $LASTEXITCODE -eq 0 } 180 'Docker did not start in 3 minutes.'
    }
    $state = Invoke-Native { docker inspect $Container --format '{{.State.Status}}' }
    if (-not $state) { throw "The container $Container does not exist. See README.md." }
    if ($state -ne 'running') {
        Write-Info "Starting $Container..."
        Invoke-Native { docker start $Container } | Out-Null
    }
    $address = Invoke-Native { docker port $Container 5432 }
    if ("$address" -ne '127.0.0.1:5433') { throw "$Container has an unexpected address: $address" }
    Wait-Until { Invoke-Native { docker exec $Container pg_isready -q -U $DatabaseUser -d facebook_test } | Out-Null; $LASTEXITCODE -eq 0 } 60 'The database did not answer in 60 seconds.'

    $secrets = Join-Path $BackendPath '.env.postgres-test'
    if (Test-Path $secrets) {
        $expected = (Read-KeyValueFile $secrets)['TEST_DB_SYSTEM_ID']
        if ((Invoke-Sql 'SELECT system_identifier FROM pg_control_system()') -ne $expected) { throw 'This is not the known test database.' }
    }
    # An own schema, because the tests of the backend delete and create theirs.
    Invoke-Sql "CREATE SCHEMA IF NOT EXISTS $DatabaseSchema" | Out-Null
    Write-Ok "127.0.0.1:5433, database facebook_test, user $DatabaseUser, schema $DatabaseSchema"
}

function Initialize-Settings {
    if (Test-Path $Settings) { return }
    $secrets = Join-Path $BackendPath '.env.postgres-test'
    if (-not (Test-Path $secrets)) { throw "Missing $secrets with the password of the test database." }
    $lines = "DB_PASSWORD=$((Read-KeyValueFile $secrets)['TEST_DB_PASSWORD'])", "JWT_SECRET=$(New-Secret 64)"
    [IO.File]::WriteAllLines($Settings, [string[]]$lines)
    Write-Info 'Generated local settings in .local\backend.env (ignored by Git).'
}

function Update-BackendJar {
    $jar = Join-Path $Local 'backend.jar'
    $sources = @(Get-Item (Join-Path $BackendPath 'pom.xml')) + @(Get-ChildItem (Join-Path $BackendPath 'src\main') -Recurse -File)
    $newest = ($sources | Measure-Object LastWriteTime -Maximum).Maximum
    if ((Test-Path $jar) -and (Get-Item $jar).LastWriteTime -gt $newest) { return }
    Write-Info 'Building the backend (the first time takes about a minute)...'
    $env:JAVA_HOME = Get-JavaHome
    Push-Location $BackendPath
    try {
        $previous = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
        cmd /c ".\mvnw.cmd -q -B -DskipTests package > `"$Logs\build.log`" 2>&1"
        $ErrorActionPreference = $previous
        if ($LASTEXITCODE -ne 0) { throw 'The backend was not built. See .local\logs\build.log.' }
    } finally { Pop-Location }
    $built = Get-ChildItem (Join-Path $BackendPath 'target') -Filter '*.jar' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    # A copy, so that the running application does not block the next build.
    Copy-Item $built.FullName $jar -Force
    (Get-Item $jar).LastWriteTime = Get-Date
}

# An empty database gets one administrator, with a random password saved only on this computer.
function Initialize-Administrator {
    $table = Invoke-Sql "SELECT to_regclass('$DatabaseSchema.account') IS NOT NULL"
    if ($table -eq 't' -and [int](Invoke-Sql "SELECT count(*) FROM $DatabaseSchema.account") -gt 0) { return }
    Write-Info 'Creating the first administrator...'
    $password = (New-Secret 12) -replace '[+/=]', '7'
    $script = {
        param($Common, $Password)
        . $Common
        Set-BackendEnvironment
        $env:SERVER_PORT = '0'
        $env:ADMIN_LOGIN = 'administrator'; $env:ADMIN_PASSWORD = $Password; $env:ADMIN_EMAIL = 'administrator@example.com'
        Set-Location $Local
        $ErrorActionPreference = 'Continue'
        cmd /c "`"`"$(Get-JavaHome)\bin\java.exe`" -jar `"$Local\backend.jar`" --init-admin > `"$Logs\init-admin.log`" 2>&1`""
        $LASTEXITCODE
    }
    # A separate process, so that the password does not stay in the variables of this console.
    $code = Start-Job $script -ArgumentList (Join-Path $PSScriptRoot 'scripts\common.ps1'), $password | Receive-Job -Wait -AutoRemoveJob | Select-Object -Last 1
    if ($code -ne 0) { throw 'The administrator was not created. See .local\logs\init-admin.log.' }
    Add-Content (Join-Path $Local 'accounts.txt') "administrator / $password" -Encoding ASCII
    Write-Ok 'login: administrator, password: in .local\accounts.txt'
}

function Start-Service([string]$Name, [int]$Port, [string]$Script, [string]$Log, [scriptblock]$Ready) {
    $owner = Get-PortOwner $Port
    if ($owner) {
        if (-not (Test-OwnProcess $owner)) { throw "Port $Port is used by another program: $($owner.Name) (process $($owner.ProcessId)). Close it and try again." }
        Wait-Until $Ready 60 "$Name runs but does not answer. Run stop-app.ps1 and try again."
        Write-Ok "already running (process $($owner.ProcessId))"
        return
    }
    if ($Port -eq 8080) { Update-BackendJar; Initialize-Administrator }
    $launcher = Start-Detached "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $PSScriptRoot "scripts\$Script")`""
    try {
        Wait-Until {
            if (& $Ready) { return $true }
            if (-not (Get-Process -Id $launcher -ErrorAction SilentlyContinue)) { throw "$Name stopped while starting." }
            return $false
        } 120 "$Name did not start in 2 minutes."
    } catch {
        if (Test-Path $Log) { Get-Content $Log -Tail 15 | ForEach-Object { Write-Host "    | $_" } }
        throw "$($_.Exception.Message) Whole log: $Log"
    }
    Write-Ok "started (process $((Get-PortOwner $Port).ProcessId)), log: $Log"
}

try {
    $BackendPath = (Resolve-Path $BackendPath).Path
    New-Item -ItemType Directory -Force $Logs, (Join-Path $Local 'files') | Out-Null
    Start-Database
    Initialize-Settings

    Write-Step 'Backend: Spring Boot'
    Start-Service 'The backend' 8080 'run-backend.ps1' (Join-Path $Logs 'backend.log') { Test-Http "$BackendUrl/api/accounts/me" 401 }

    Write-Step 'Frontend: React'
    if (-not (Test-Path (Join-Path $Root 'node_modules\vite'))) {
        Write-Info 'Installing libraries...'
        $node = Get-NodeExe
        $env:Path = "$(Split-Path $node);$env:Path"
        Push-Location $Root
        try { Invoke-Native { npm.cmd ci } | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' } } finally { Pop-Location }
    }
    Start-Service 'The frontend' 5173 'run-frontend.ps1' (Join-Path $Logs 'frontend.log') { Test-Http "$FrontendUrl/" 200 }

    if (-not $NoBrowser) {
        Write-Step 'Google Chrome'
        $chrome = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA) | Where-Object { $_ } |
            ForEach-Object { Join-Path $_ 'Google\Chrome\Application\chrome.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1
        if ($chrome) { Start-Detached "`"$chrome`" $FrontendUrl" | Out-Null; Write-Ok "opened $FrontendUrl" }
        else { Write-Info "Chrome was not found. Open $FrontendUrl yourself." }
    }
    Write-Host "`nReady: $FrontendUrl   API documentation: $BackendUrl/swagger-ui.html" -ForegroundColor Green
    Write-Host 'To stop everything: .\stop-app.ps1'
    if (Test-Path (Join-Path $Local 'accounts.txt')) { Write-Host "Local logins and passwords: $(Join-Path $Local 'accounts.txt')" }
} catch {
    Write-Host "`nERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
