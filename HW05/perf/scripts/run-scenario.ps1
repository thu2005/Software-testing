param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("Load", "Stress", "Spike", "Endurance")]
    [string]$Scenario,

    [System.Security.SecureString]$AdminPassword,

    [ValidateRange(0, 2147483647)]
    [int]$BackendPid = 0
)

$ErrorActionPreference = "Stop"
$planDate = "20261123"
$studentId = "23120170"
$hw05Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$courseRepo = Split-Path -Parent $hw05Root
$workspaceRoot = Split-Path -Parent $courseRepo
$backendDirectory = Join-Path $workspaceRoot "CSC13003-eshop/backend"
$backendEntry = Join-Path $backendDirectory "server.js"
$planStem = "${studentId}_${Scenario}_${planDate}"
$planPath = Join-Path $hw05Root "perf/plans/jmeter/$planStem.jmx"
$propertiesPath = Join-Path $hw05Root "perf/config/jmeter-run.properties"
$couponDataPath = Join-Path $hw05Root "perf/data/coupons.csv"
$monitorScript = Join-Path $hw05Root "perf/scripts/monitor-resource.ps1"
$analyzer = Join-Path $hw05Root "perf/scripts/analyze-jtl.py"
$jtlPath = Join-Path $hw05Root "perf/results/jtl/$planStem.jtl"
$jmeterLogPath = Join-Path $hw05Root "perf/results/logs/$planStem.log"
$htmlPath = Join-Path $hw05Root "perf/results/html/$planStem"
$resourcePath = Join-Path $hw05Root "perf/results/resource/$planStem.csv"
$analysisPath = Join-Path $hw05Root "perf/results/analysis/$planStem-metrics.txt"
$screenshotPath = Join-Path $hw05Root "reports/screenshots/$planStem.png"
$manifestPath = Join-Path $hw05Root "reports/run-manifest.md"
$stopSignalPath = Join-Path $hw05Root "perf/results/resource/$planStem.monitor.stop"
$backendStdoutPath = Join-Path $hw05Root "perf/results/resource/$planStem-backend.stdout.log"
$backendStderrPath = Join-Path $hw05Root "perf/results/resource/$planStem-backend.stderr.log"
$runId = "H5{0}{1}" -f $Scenario.Substring(0, 1).ToUpperInvariant(), (Get-Date -Format "yyyyMMddHHmmss")
$startedAt = Get-Date
$startedBackend = $false
$monitorProcess = $null
$monitorExitCode = -1
$jmeterExitCode = -1
$cleanupStatus = "not-checked"
$emergencyCleanup = "not-needed"
$runStatus = "invalid"
$notes = @()
$previousPasswordEnvironment = $env:ESHOP_ADMIN_PASSWORD
$plainPassword = $null
$baselineCount = -1
$sampleCount = 0
$failureCount = 0
$extractionMarkers = 0
$screenshotState = "MISSING: reports/screenshots/$planStem.png"
$runStarted = $false
$manifestAppended = $false

if ((Get-Date -Format "yyyyMMdd") -ne $planDate) {
    throw "Plan date is $planDate but local run date is $(Get-Date -Format 'yyyyMMdd'). Generate plans for the actual run date before graded execution."
}

foreach ($requiredFile in @($planPath, $propertiesPath, $monitorScript, $analyzer, $backendEntry)) {
    if (-not (Test-Path -LiteralPath $requiredFile -PathType Leaf)) {
        throw "Required file not found: $requiredFile"
    }
}

if ($Scenario -eq "Endurance") {
    if (-not (Test-Path -LiteralPath $couponDataPath -PathType Leaf)) {
        throw "Endurance coupon data was not found: $couponDataPath"
    }
    $couponRows = @(Import-Csv -LiteralPath $couponDataPath)
    $minimumEnduranceRows = 57372
    if ($couponRows.Count -lt $minimumEnduranceRows) {
        throw "Endurance requires at least $minimumEnduranceRows coupon rows; found $($couponRows.Count)"
    }
    $uniqueSuffixes = @($couponRows.couponSuffix | Sort-Object -Unique).Count
    if ($uniqueSuffixes -ne $couponRows.Count) {
        throw "Endurance coupon data contains duplicate suffixes ($uniqueSuffixes unique of $($couponRows.Count))"
    }
}

$jmeterCandidates = @(
    (Get-Command jmeter.bat -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1),
    "C:\Users\X1 Carbon\apache-jmeter-5.6.3\bin\jmeter.bat"
) | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) }
$jmeter = $jmeterCandidates | Select-Object -First 1
if (-not $jmeter) { throw "Apache JMeter 5.6.3 was not found" }

$python = Get-Command python -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $python) { throw "Python was not found; analyze-jtl.py cannot run" }

foreach ($target in @(
    $jtlPath,
    $jmeterLogPath,
    $resourcePath,
    $analysisPath,
    $stopSignalPath,
    $backendStdoutPath,
    $backendStderrPath
)) {
    if (Test-Path -LiteralPath $target) {
        throw "Refusing to overwrite existing graded artifact: $target"
    }
}
if (Test-Path -LiteralPath $htmlPath) {
    throw "Refusing to overwrite existing HTML report folder: $htmlPath"
}

foreach ($directory in @(
    (Split-Path -Parent $jtlPath),
    (Split-Path -Parent $jmeterLogPath),
    (Split-Path -Parent $htmlPath),
    (Split-Path -Parent $resourcePath),
    (Split-Path -Parent $analysisPath),
    (Split-Path -Parent $screenshotPath),
    (Split-Path -Parent $manifestPath)
)) {
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
}

if (-not $AdminPassword) {
    $AdminPassword = Read-Host "EShop admin password (input hidden)" -AsSecureString
}
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($AdminPassword)
try {
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}
if ([string]::IsNullOrWhiteSpace($plainPassword)) { throw "Admin password cannot be empty" }

if (-not ([System.Management.Automation.PSTypeName]'KeepAwake.NativeMethods').Type) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
namespace KeepAwake {
    public static class NativeMethods {
        [DllImport("kernel32.dll", SetLastError = true)]
        public static extern uint SetThreadExecutionState(uint esFlags);
    }
}
'@
}
$esContinuous = [uint32]2147483648
$esSystemRequired = [uint32]0x00000001
$esDisplayRequired = [uint32]0x00000002

function Test-BackendReady {
    try {
        Invoke-WebRequest -UseBasicParsing -Uri "http://localhost:3000/api/coupons" -TimeoutSec 2 | Out-Null
        return $true
    }
    catch {
        if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) { return $true }
        return $false
    }
}

function Get-AdminSession {
    param([string]$Password)
    $body = @{ email = "admin@eshop.com"; password = $Password } | ConvertTo-Json -Compress
    $response = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/login" -ContentType "application/json" -Body $body -TimeoutSec 10
    if (-not $response.token -or $response.user.role -ne "admin") {
        throw "Admin preflight did not return an admin JWT"
    }
    return $response.token
}

function Get-Coupons {
    param([string]$Token)
    return @(Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/coupons" -Headers @{ Authorization = "Bearer $Token" } -TimeoutSec 10)
}

function Add-ManifestRow {
    param(
        [string]$Status,
        [int]$Samples,
        [int]$Failures,
        [int]$ExtractionMarkers,
        [string]$Cleanup,
        [string]$Screenshot,
        [string]$NoteText
    )
    if (-not (Test-Path -LiteralPath $manifestPath)) {
        $header = @"
# HW05 Run Manifest

| Scenario | Started (Asia/Bangkok) | Ended (Asia/Bangkok) | Status | Plan | Raw JTL | JMeter log | HTML | Resource CSV | Analysis | Samples | Failures | Extraction markers | Cleanup | Screenshot | Notes |
|---|---|---|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|
"@
        [System.IO.File]::WriteAllText($manifestPath, $header, [System.Text.UTF8Encoding]::new($false))
    }
    $endedAt = Get-Date
    $row = "| $Scenario | $($startedAt.ToString('yyyy-MM-dd HH:mm:ss zzz')) | $($endedAt.ToString('yyyy-MM-dd HH:mm:ss zzz')) | $Status | `perf/plans/jmeter/$planStem.jmx` | `perf/results/jtl/$planStem.jtl` | `perf/results/logs/$planStem.log` | `perf/results/html/$planStem/` | `perf/results/resource/$planStem.csv` | `perf/results/analysis/$planStem-metrics.txt` | $Samples | $Failures | $ExtractionMarkers | $Cleanup | $Screenshot | $NoteText |`r`n"
    [System.IO.File]::AppendAllText($manifestPath, $row, [System.Text.UTF8Encoding]::new($false))
}

try {
    [KeepAwake.NativeMethods]::SetThreadExecutionState($esContinuous -bor $esSystemRequired -bor $esDisplayRequired) | Out-Null
    $env:ESHOP_ADMIN_PASSWORD = $plainPassword

    if (-not (Test-BackendReady)) {
        $node = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
        if (-not $node) { throw "Node.js was not found; the EShop backend cannot start" }
        $backendProcess = Start-Process -FilePath $node `
            -ArgumentList "server.js" -WorkingDirectory $backendDirectory `
            -RedirectStandardOutput $backendStdoutPath -RedirectStandardError $backendStderrPath `
            -WindowStyle Hidden -PassThru
        $BackendPid = $backendProcess.Id
        $startedBackend = $true
        for ($attempt = 0; $attempt -lt 20 -and -not (Test-BackendReady); $attempt++) {
            Start-Sleep -Milliseconds 500
        }
        if (-not (Test-BackendReady)) { throw "Backend did not become ready on port 3000" }
    }
    elseif ($BackendPid -eq 0) {
        $listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $listener) { throw "Backend is reachable but its PID could not be resolved; rerun with -BackendPid <pid>" }
        $BackendPid = $listener.OwningProcess
    }

    $tokenBefore = Get-AdminSession -Password $plainPassword
    $couponsBefore = Get-Coupons -Token $tokenBefore
    $baselineCount = $couponsBefore.Count
    $staleOwned = @($couponsBefore | Where-Object { $_.code -and $_.code.StartsWith($runId) })
    if ($staleOwned.Count -ne 0) { throw "Preflight found $($staleOwned.Count) stale coupon(s) for run_id $runId" }

    Write-Host "Scenario: $Scenario"
    Write-Host "Plan: $planPath"
    Write-Host "Backend PID: $BackendPid"
    Write-Host "Expected screenshot: $screenshotPath"
    Write-Host "Keep-awake: active for this runner process"
    Write-Host "Starting headless JMeter; keep JMeter console and Task Manager visible in the video frame."

    $monitorArguments = @(
        "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $monitorScript,
        "-BackendPid", $BackendPid, "-OutputPath", $resourcePath,
        "-StopSignalPath", $stopSignalPath, "-IntervalSeconds", "1"
    )
    $monitorProcess = Start-Process -FilePath "powershell.exe" -ArgumentList $monitorArguments -WindowStyle Hidden -PassThru

    Push-Location $hw05Root
    try {
        $runStarted = $true
        & $jmeter -n -t $planPath -q $propertiesPath "-Jrun_id=$runId" `
            -l $jtlPath -j $jmeterLogPath -e -o $htmlPath
        $jmeterExitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
        [System.IO.File]::WriteAllText($stopSignalPath, "stop", [System.Text.UTF8Encoding]::new($false))
        if ($monitorProcess) {
            $monitorExited = $monitorProcess.WaitForExit(15000)
            if (-not $monitorExited) {
                Stop-Process -Id $monitorProcess.Id -Force
                $monitorExitCode = -2
            }
            else {
                $monitorExitCode = $monitorProcess.ExitCode
            }
        }
        if (Test-Path -LiteralPath $stopSignalPath) { Remove-Item -LiteralPath $stopSignalPath -Force }
    }

    if ($jmeterExitCode -ne 0) { $notes += "JMeter exit=$jmeterExitCode" }
    if ($monitorExitCode -ne 0) { $notes += "resource monitor exit=$monitorExitCode" }
    if (-not (Test-Path -LiteralPath $jtlPath) -or (Get-Item -LiteralPath $jtlPath).Length -eq 0) { throw "Raw JTL is missing or empty" }
    if (-not (Test-Path -LiteralPath $jmeterLogPath) -or (Get-Item -LiteralPath $jmeterLogPath).Length -eq 0) { throw "JMeter log is missing or empty" }
    if (-not (Test-Path -LiteralPath (Join-Path $htmlPath "index.html"))) { throw "HTML dashboard index.html is missing" }
    if (-not (Test-Path -LiteralPath $resourcePath) -or (Get-Content -LiteralPath $resourcePath).Count -lt 2) { throw "Resource CSV has no samples" }

    $jtlRows = @(Import-Csv -LiteralPath $jtlPath)
    $sampleCount = $jtlRows.Count
    $failureCount = @($jtlRows | Where-Object { $_.success -ne "true" }).Count
    $extractionMarkers = (Select-String -LiteralPath $jtlPath -Pattern "EXTRACTION_FAILED").Count
    $csvExhaustion = (Select-String -LiteralPath $jmeterLogPath -Pattern "End of file|<EOF>|CSV.*exhaust" -CaseSensitive:$false).Count
    if ($extractionMarkers -ne 0) { $notes += "extraction markers=$extractionMarkers" }
    if ($csvExhaustion -ne 0) { $notes += "possible CSV exhaustion markers=$csvExhaustion" }
    if ($failureCount -ne 0) { $notes += "failed samples=$failureCount; classify from JTL before reporting a SUT bug" }

    $analysisOutput = & $python $analyzer $jtlPath 2>&1
    if ($LASTEXITCODE -ne 0) { throw "JTL analyzer failed" }
    [System.IO.File]::WriteAllLines($analysisPath, [string[]]$analysisOutput, [System.Text.UTF8Encoding]::new($false))

    $tokenAfter = Get-AdminSession -Password $plainPassword
    $couponsAfter = Get-Coupons -Token $tokenAfter
    $ownedAfter = @($couponsAfter | Where-Object { $_.code -and $_.code.StartsWith($runId) })
    if ($ownedAfter.Count -eq 0 -and $couponsAfter.Count -eq $baselineCount) {
        $cleanupStatus = "PASS ($($baselineCount)->$($couponsAfter.Count), owned=0)"
    }
    else {
        $cleanupStatus = "FAIL ($($baselineCount)->$($couponsAfter.Count), owned=$($ownedAfter.Count))"
        foreach ($coupon in $ownedAfter) {
            Invoke-RestMethod -Method Delete -Uri "http://localhost:3000/api/admin/coupons/$($coupon.id)" -Headers @{ Authorization = "Bearer $tokenAfter" } -TimeoutSec 10 | Out-Null
        }
        $emergencyCleanup = "removed $($ownedAfter.Count) owned coupon(s)"
        $notes += "tearDown cleanup failed; emergency cleanup: $emergencyCleanup"
    }

    $screenshotState = if (Test-Path -LiteralPath $screenshotPath) { "present" } else { "MISSING: reports/screenshots/$planStem.png" }
    if ($screenshotState -like "MISSING*") { $notes += "capture the required tool + backend resource screenshot" }

    $runStatus = if (
        $jmeterExitCode -eq 0 -and
        $monitorExitCode -eq 0 -and
        $extractionMarkers -eq 0 -and
        $csvExhaustion -eq 0 -and
        $cleanupStatus.StartsWith("PASS")
    ) { "complete" } else { "invalid-review-required" }

    Add-ManifestRow -Status $runStatus -Samples $sampleCount -Failures $failureCount `
        -ExtractionMarkers $extractionMarkers -Cleanup $cleanupStatus `
        -Screenshot $screenshotState -NoteText (($notes -join "; ") -replace '\|', '/')
    $manifestAppended = $true

    Write-Host "Run status: $runStatus"
    Write-Host "Raw JTL: $jtlPath"
    Write-Host "HTML dashboard: $htmlPath"
    Write-Host "Resource CSV: $resourcePath"
    Write-Host "Manifest: $manifestPath"
    Write-Host "Cleanup: $cleanupStatus"

    if ($runStatus -ne "complete") { throw "Run did not pass the evidence-integrity gate; see manifest and retained raw artifacts" }
}
catch {
    $runnerError = $_.Exception.Message
    $notes += "runner exception: $runnerError"

    if ($runStarted -and $cleanupStatus -eq "not-checked" -and $baselineCount -ge 0) {
        try {
            $recoveryToken = Get-AdminSession -Password $plainPassword
            $recoveryCoupons = Get-Coupons -Token $recoveryToken
            $recoveryOwned = @($recoveryCoupons | Where-Object { $_.code -and $_.code.StartsWith($runId) })
            if ($recoveryOwned.Count -eq 0 -and $recoveryCoupons.Count -eq $baselineCount) {
                $cleanupStatus = "PASS ($baselineCount->$($recoveryCoupons.Count), owned=0)"
            }
            else {
                $cleanupStatus = "FAIL ($baselineCount->$($recoveryCoupons.Count), owned=$($recoveryOwned.Count))"
                foreach ($coupon in $recoveryOwned) {
                    Invoke-RestMethod -Method Delete -Uri "http://localhost:3000/api/admin/coupons/$($coupon.id)" `
                        -Headers @{ Authorization = "Bearer $recoveryToken" } -TimeoutSec 10 | Out-Null
                }
                $notes += "emergency cleanup removed $($recoveryOwned.Count) owned coupon(s)"
            }
        }
        catch {
            $cleanupStatus = "ERROR during recovery check"
            $notes += "cleanup recovery exception: $($_.Exception.Message)"
        }
    }

    if ($runStarted -and -not $manifestAppended) {
        Add-ManifestRow -Status "invalid-runner-error" -Samples $sampleCount -Failures $failureCount `
            -ExtractionMarkers $extractionMarkers -Cleanup $cleanupStatus `
            -Screenshot $screenshotState -NoteText (($notes -join "; ") -replace '\|', '/')
        $manifestAppended = $true
    }
    throw
}
finally {
    if ($monitorProcess -and -not $monitorProcess.HasExited) {
        [System.IO.File]::WriteAllText($stopSignalPath, "stop", [System.Text.UTF8Encoding]::new($false))
        $monitorProcess.WaitForExit(5000) | Out-Null
        if (-not $monitorProcess.HasExited) { Stop-Process -Id $monitorProcess.Id -Force }
    }
    if (Test-Path -LiteralPath $stopSignalPath) { Remove-Item -LiteralPath $stopSignalPath -Force }
    if ($startedBackend -and $BackendPid -gt 0) {
        Stop-Process -Id $BackendPid -Force -ErrorAction SilentlyContinue
    }
    [KeepAwake.NativeMethods]::SetThreadExecutionState($esContinuous) | Out-Null
    $env:ESHOP_ADMIN_PASSWORD = $previousPasswordEnvironment
    $plainPassword = $null
    if ($AdminPassword) { $AdminPassword.Dispose() }
}
