$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'back'
$frontend = Join-Path $root 'front'
$backendPort = 8001
$frontendPort = 5198
$backendMarker = Join-Path $env:TEMP 'storyforge-refonte-backend-8001.pid'
$frontendMarker = Join-Path $env:TEMP 'storyforge-refonte-vite-5198.pid'

function Get-ListenerIds([int]$Port) {
    return @((Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique))
}

function Test-ManagedListener([int]$Port, [string]$Marker, [string]$ExpectedCommand) {
    $ids = Get-ListenerIds $Port
    if ($ids.Count -eq 0) { return $false }
    if ($ids.Count -ne 1) { throw "Port $Port has multiple listeners; refusing to alter them." }
    if (-not (Test-Path -LiteralPath $Marker)) { throw "Port $Port is occupied by an unverified process (PID $($ids[0])); it was left running." }
    $markerPid = [int](Get-Content -LiteralPath $Marker -Raw).Trim()
    if ($markerPid -ne [int]$ids[0]) { throw "Port $Port is occupied by an unverified process (PID $($ids[0])); it was left running." }
    $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId=$markerPid" -ErrorAction SilentlyContinue
    if (-not $processInfo -or $processInfo.CommandLine -notmatch $ExpectedCommand) {
        throw "The process on port $Port does not match the recorded refonte service; it was left running."
    }
    return $true
}

function Wait-ListeningPort([int]$Port, [int]$Seconds = 20) {
    $until = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $until) {
        if ((Get-ListenerIds $Port).Count -gt 0) { return }
        Start-Sleep -Milliseconds 250
    }
    throw "Port $Port did not become available. Check the temporary logs in `$env:TEMP."
}

function Get-HttpStatus([string[]]$Arguments) {
    $status = & curl.exe --noproxy '*' --silent --show-error --connect-timeout 3 --max-time 8 --output NUL --write-out '%{http_code}' @Arguments
    if ($LASTEXITCODE -ne 0) { throw "HTTP check failed: curl exit $LASTEXITCODE" }
    return [int]$status
}

foreach ($path in @(
    (Join-Path $backend '.env'),
    (Join-Path $backend '.env.local'),
    (Join-Path $backend 'vendor/autoload.php'),
    (Join-Path $backend 'config/jwt/private.pem'),
    (Join-Path $backend 'config/jwt/public.pem'),
    (Join-Path $frontend '.env.local'),
    (Join-Path $frontend 'node_modules/vite/bin/vite.js')
)) {
    if (-not (Test-Path -LiteralPath $path)) { throw "Required local prerequisite is missing: $path" }
}

$php = (Get-Command php -ErrorAction Stop).Source
$node = (Get-Command node.exe -ErrorAction Stop).Source
$databaseCheck = (& $php (Join-Path $backend 'bin/console') doctrine:query:sql 'SELECT DATABASE() AS db_name' --env=dev --no-debug 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0 -or $databaseCheck -notmatch '\bjdr_app\b') {
    throw 'The configured local database could not be verified as jdr_app. No server was started.'
}

if (-not (Test-ManagedListener $backendPort $backendMarker 'php\.exe.*-S 127\.0\.0\.1:8001.*public/dev-router\.php')) {
    $backendOut = Join-Path $env:TEMP 'storyforge-refonte-backend.out.log'
    $backendErr = Join-Path $env:TEMP 'storyforge-refonte-backend.err.log'
    $backendProcess = Start-Process -FilePath $php -ArgumentList @('-S', "127.0.0.1:$backendPort", '-t', 'public', 'public/dev-router.php') -WorkingDirectory $backend -WindowStyle Hidden -RedirectStandardOutput $backendOut -RedirectStandardError $backendErr -PassThru
    [IO.File]::WriteAllText($backendMarker, [string]$backendProcess.Id, [Text.UTF8Encoding]::new($false))
    Wait-ListeningPort $backendPort
}

$frontendCommand = [regex]::Escape((Join-Path $frontend 'node_modules/vite/bin/vite.js'))
if (-not (Test-ManagedListener $frontendPort $frontendMarker "node\.exe.*$frontendCommand.*5198")) {
    $viteOut = Join-Path $env:TEMP 'storyforge-refonte-vite.out.log'
    $viteErr = Join-Path $env:TEMP 'storyforge-refonte-vite.err.log'
    $viteProcess = Start-Process -FilePath $node -ArgumentList @((Join-Path $frontend 'node_modules/vite/bin/vite.js'), '--configLoader', 'runner', '--host', '127.0.0.1', '--port', "$frontendPort", '--strictPort') -WorkingDirectory $frontend -WindowStyle Hidden -RedirectStandardOutput $viteOut -RedirectStandardError $viteErr -PassThru
    [IO.File]::WriteAllText($frontendMarker, [string]$viteProcess.Id, [Text.UTF8Encoding]::new($false))
    Wait-ListeningPort $frontendPort
}

$frontendStatus = Get-HttpStatus @("http://127.0.0.1:$frontendPort/")
$meStatus = Get-HttpStatus @("http://127.0.0.1:$backendPort/api/me")
$loginStatus = Get-HttpStatus @('-X', 'POST', '-H', 'Content-Type: application/json', '--data', '{}', "http://127.0.0.1:$backendPort/api/login_check")
if ($frontendStatus -ne 200) { throw "Frontend returned HTTP $frontendStatus." }
if ($meStatus -ne 401) { throw "Unauthenticated /api/me returned HTTP $meStatus; expected 401." }
if ($loginStatus -notin @(400, 401)) { throw "Empty /api/login_check returned HTTP $loginStatus; expected 400 or 401." }

$frontendConfig = (& curl.exe --noproxy '*' --silent --show-error --connect-timeout 3 --max-time 8 "http://127.0.0.1:$frontendPort/src/config.js" | Out-String)
if ($LASTEXITCODE -ne 0 -or $frontendConfig -notmatch [regex]::Escape("http://127.0.0.1:$backendPort/api")) {
    throw 'Vite is not using the refonte backend URL.'
}

$preflight = (& curl.exe --noproxy '*' --silent --show-error --connect-timeout 3 --max-time 8 -X OPTIONS -H "Origin: http://127.0.0.1:$frontendPort" -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type' -D - --output NUL "http://127.0.0.1:$backendPort/api/login_check" 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0 -or $preflight -notmatch [regex]::Escape("Access-Control-Allow-Origin: http://127.0.0.1:$frontendPort")) {
    throw 'The refonte CORS preflight did not allow the local frontend origin.'
}

Write-Output 'Local services are ready.'
Write-Output "Frontend: http://127.0.0.1:$frontendPort/login"
Write-Output "Backend:  http://127.0.0.1:$backendPort/api"
Write-Output 'Database: jdr_app (verified read-only)'
Write-Output "Unauthenticated checks: /api/me=$meStatus, empty login_check=$loginStatus, CORS=allowed"
Write-Output 'No user credentials were submitted. Sign in manually in the browser.'
Write-Output 'No migration or schema update was run.'
