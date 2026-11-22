param(
    [Parameter(Mandatory = $true)]
    [ValidateRange(1, 2147483647)]
    [int]$BackendPid,

    [Parameter(Mandatory = $true)]
    [string]$OutputPath,

    [Parameter(Mandatory = $true)]
    [string]$StopSignalPath,

    [ValidateRange(1, 60)]
    [int]$IntervalSeconds = 1
)

$ErrorActionPreference = "Stop"
$outputDirectory = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null

$encoding = [System.Text.UTF8Encoding]::new($false)
$writer = [System.IO.StreamWriter]::new($OutputPath, $false, $encoding)
$logicalProcessors = [Environment]::ProcessorCount

try {
    $writer.WriteLine("timestamp_local,backend_pid,backend_cpu_pct_total_capacity,backend_rss_mb,backend_private_mb")
    $writer.Flush()

    $previous = Get-Process -Id $BackendPid -ErrorAction Stop
    $previousCpuSeconds = $previous.CPU
    $previousTime = Get-Date

    while (-not (Test-Path -LiteralPath $StopSignalPath)) {
        Start-Sleep -Seconds $IntervalSeconds
        $now = Get-Date
        $process = Get-Process -Id $BackendPid -ErrorAction SilentlyContinue
        if (-not $process) {
            throw "Backend process $BackendPid stopped during resource monitoring"
        }

        $wallSeconds = ($now - $previousTime).TotalSeconds
        $normalizedCpu = if ($wallSeconds -gt 0) {
            (($process.CPU - $previousCpuSeconds) / $wallSeconds) * 100 / $logicalProcessors
        } else { 0 }

        $writer.WriteLine((
            '"{0}",{1},{2:F3},{3:F3},{4:F3}' -f
            $now.ToString("o"),
            $BackendPid,
            $normalizedCpu,
            ($process.WorkingSet64 / 1MB),
            ($process.PrivateMemorySize64 / 1MB)
        ))
        $writer.Flush()
        $previousCpuSeconds = $process.CPU
        $previousTime = $now
    }
}
finally {
    $writer.Dispose()
}
