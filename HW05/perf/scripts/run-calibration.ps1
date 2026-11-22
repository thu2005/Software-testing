param(
    [Parameter(Mandatory = $true)]
    [string]$AdminPassword,
    [int[]]$VirtualUsers = @(1, 2, 4, 8, 16, 32),
    [ValidateRange(5, 300)]
    [int]$DurationSeconds = 15,
    [ValidateRange(0, 60000)]
    [int]$ThinkDelayMs = 50,
    [ValidateRange(0, 60000)]
    [int]$ThinkRangeMs = 100,
    [int]$BackendPid = 0,
    [ValidateRange(0, 120)]
    [int]$RampSeconds = 0,
    [ValidatePattern('^[a-z0-9-]+$')]
    [string]$RunLabel = "cal"
)

$ErrorActionPreference = "Stop"
$hw05Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$jmeter = "C:\Users\X1 Carbon\apache-jmeter-5.6.3\bin\jmeter.bat"
$plan = Join-Path $hw05Root "perf/plans/jmeter/23120170_Calibration_Probe.jmx"
$properties = Join-Path $hw05Root "perf/config/jmeter-run.properties"
$resultDirectory = Join-Path $hw05Root "perf/results/calibration"
$analyzer = Join-Path $hw05Root "perf/scripts/analyze-jtl.py"

if (-not (Test-Path -LiteralPath $jmeter)) { throw "JMeter not found: $jmeter" }
if (-not (Test-Path -LiteralPath $plan)) { throw "Probe plan not found: $plan" }
if ($BackendPid -eq 0) {
    $BackendPid = (Get-CimInstance Win32_Process | Where-Object {
        $_.Name -eq "node.exe" -and $_.CommandLine -match "server\.js"
    } | Select-Object -First 1 -ExpandProperty ProcessId)
}
if (-not $BackendPid) { throw "Running EShop backend node process not found" }

New-Item -ItemType Directory -Force -Path $resultDirectory | Out-Null
$summaries = @()

foreach ($vu in $VirtualUsers) {
    $stem = "$RunLabel-vu{0:D3}-t{1:D3}" -f $vu, $ThinkDelayMs
    $actualRamp = if ($RampSeconds -gt 0) { $RampSeconds } else { [Math]::Min($vu, 10) }
    $jtl = Join-Path $resultDirectory "$stem.jtl"
    $log = Join-Path $resultDirectory "$stem.log"
    $resource = Join-Path $resultDirectory "$stem-resource.csv"
    foreach ($path in @($jtl, $log, $resource)) {
        if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force }
    }

    $monitor = Start-Job -ArgumentList $BackendPid, ($DurationSeconds + 10) -ScriptBlock {
        param($PidToWatch, $Seconds)
        $logical = [Environment]::ProcessorCount
        $previous = Get-Process -Id $PidToWatch -ErrorAction Stop
        $previousCpu = $previous.CPU
        $previousTime = Get-Date
        for ($i = 0; $i -lt $Seconds; $i++) {
            Start-Sleep -Seconds 1
            $now = Get-Date
            $process = Get-Process -Id $PidToWatch -ErrorAction SilentlyContinue
            if (-not $process) { break }
            $elapsed = ($now - $previousTime).TotalSeconds
            $cpu = if ($elapsed -gt 0) { (($process.CPU - $previousCpu) / $elapsed) * 100 / $logical } else { 0 }
            [pscustomobject][ordered]@{
                timestamp = $now.ToString("o")
                backend_pid = $PidToWatch
                backend_cpu_pct_total_capacity = [Math]::Round($cpu, 3)
                backend_rss_mb = [Math]::Round($process.WorkingSet64 / 1MB, 3)
            }
            $previousCpu = $process.CPU
            $previousTime = $now
        }
    }

    Push-Location $hw05Root
    try {
        $previousAdminPassword = $env:ESHOP_ADMIN_PASSWORD
        $env:ESHOP_ADMIN_PASSWORD = $AdminPassword
        $runId = "H5C{0}{1:D3}" -f (Get-Date -Format "HHmmss"), $vu
        & $jmeter -n -t $plan -p $properties `
            "-Jprobe_threads=$vu" `
            "-Jprobe_ramp=$actualRamp" "-Jprobe_duration=$DurationSeconds" `
            "-Jthink_delay=$ThinkDelayMs" "-Jthink_range=$ThinkRangeMs" `
            "-Jrun_id=$runId" -l $jtl -j $log
        if ($LASTEXITCODE -ne 0) { throw "JMeter probe failed for $vu VU with exit code $LASTEXITCODE" }
    }
    finally {
        $env:ESHOP_ADMIN_PASSWORD = $previousAdminPassword
        Pop-Location
        Stop-Job -Job $monitor -ErrorAction SilentlyContinue
        $samples = Receive-Job -Job $monitor
        Remove-Job -Job $monitor -Force
        $samples | Export-Csv -LiteralPath $resource -NoTypeInformation -Encoding utf8
    }

    $analysis = (& python $analyzer $jtl --json) | ConvertFrom-Json
    $resourceRows = Import-Csv -LiteralPath $resource
    $summaries += [pscustomobject][ordered]@{
        virtual_users = $vu
        ramp_seconds = $actualRamp
        duration_seconds = $DurationSeconds
        think_delay_ms = $ThinkDelayMs
        think_range_ms = $ThinkRangeMs
        samples = $analysis.all.samples
        p95_ms = $analysis.all.p95_ms
        p99_ms = $analysis.all.p99_ms
        error_pct = $analysis.all.error_pct
        throughput_rps = $analysis.all.throughput_rps
        backend_cpu_peak_pct_total_capacity = ($resourceRows | Measure-Object -Property backend_cpu_pct_total_capacity -Maximum).Maximum
        backend_rss_peak_mb = ($resourceRows | Measure-Object -Property backend_rss_mb -Maximum).Maximum
        jtl = "perf/results/calibration/$stem.jtl"
        resource_csv = "perf/results/calibration/$stem-resource.csv"
    }
    Write-Output ("Completed {0} VU: p95={1} ms, errors={2}%, throughput={3} RPS" -f $vu, $analysis.all.p95_ms, $analysis.all.error_pct, $analysis.all.throughput_rps)
}

$summaryName = if ($RunLabel -eq "cal") { "calibration-summary.csv" } else { "$RunLabel-summary.csv" }
$summaryPath = Join-Path $resultDirectory $summaryName
$summaries | Export-Csv -LiteralPath $summaryPath -NoTypeInformation -Encoding utf8
Write-Output "Calibration summary: $summaryPath"
