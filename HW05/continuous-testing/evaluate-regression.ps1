param(
    [Parameter(Mandatory = $true)]
    [string]$BaselineMetricsPath,

    [Parameter(Mandatory = $true)]
    [string]$CandidateMetricsPath,

    [string]$PolicyPath = ""
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($PolicyPath)) {
    $PolicyPath = Join-Path $PSScriptRoot "policy.json"
}
$policy = Get-Content -Raw -LiteralPath $PolicyPath | ConvertFrom-Json
$baseline = Get-Content -Raw -LiteralPath $BaselineMetricsPath | ConvertFrom-Json
$candidate = Get-Content -Raw -LiteralPath $CandidateMetricsPath | ConvertFrom-Json
$limits = $policy.regression
$findings = [System.Collections.Generic.List[object]]::new()

function Add-Finding {
    param([string]$Metric, [string]$Label, [double]$Baseline, [double]$Candidate, [string]$Reason)
    $findings.Add([pscustomobject][ordered]@{
        metric = $Metric
        label = $Label
        baseline = $Baseline
        candidate = $Candidate
        reason = $Reason
    })
}

$baselineSeries = [ordered]@{ ALL = $baseline.all }
$candidateSeries = [ordered]@{ ALL = $candidate.all }
foreach ($property in $baseline.labels.PSObject.Properties) { $baselineSeries[$property.Name] = $property.Value }
foreach ($property in $candidate.labels.PSObject.Properties) { $candidateSeries[$property.Name] = $property.Value }

foreach ($label in $baselineSeries.Keys) {
    if (-not $candidateSeries.Contains($label)) {
        Add-Finding "missing-label" $label 1 0 "Candidate metrics omitted a baseline sampler"
        continue
    }
    $before = $baselineSeries[$label]
    $after = $candidateSeries[$label]
    $absoluteIncrease = [double]$after.p95_ms - [double]$before.p95_ms
    $relativeIncrease = if ([double]$before.p95_ms -gt 0) {
        $absoluteIncrease * 100.0 / [double]$before.p95_ms
    } else { 0.0 }

    if ($absoluteIncrease -ge [double]$limits.p95AbsoluteIncreaseMs -and
        $relativeIncrease -ge [double]$limits.p95RelativeIncreasePct) {
        Add-Finding "p95-regression" $label ([double]$before.p95_ms) ([double]$after.p95_ms) `
            ("Increase {0:N1}% and {1:N1} ms exceeds both noise gates" -f $relativeIncrease, $absoluteIncrease)
    }
    if ([double]$after.error_pct -gt [double]$limits.maximumErrorPct) {
        Add-Finding "error-rate" $label ([double]$before.error_pct) ([double]$after.error_pct) `
            "Candidate error rate exceeds the policy maximum"
    }
}

$throughputDrop = if ([double]$baseline.all.throughput_rps -gt 0) {
    ([double]$baseline.all.throughput_rps - [double]$candidate.all.throughput_rps) * 100.0 /
        [double]$baseline.all.throughput_rps
} else { 0.0 }
if ($throughputDrop -ge [double]$limits.throughputDropPct) {
    Add-Finding "throughput-regression" "ALL" ([double]$baseline.all.throughput_rps) `
        ([double]$candidate.all.throughput_rps) ("Drop {0:N1}% exceeds policy" -f $throughputDrop)
}

$result = [pscustomobject][ordered]@{
    status = if ($findings.Count -eq 0) { "PASS" } else { "CONFIRMATION_REQUIRED" }
    baseline = $BaselineMetricsPath
    candidate = $CandidateMetricsPath
    confirmationRuns = if ($findings.Count -eq 0) { 0 } else { [int]$limits.confirmationRuns }
    findings = @($findings)
    note = if ($findings.Count -eq 0) {
        "No dual-gate p95, error-rate, or throughput regression detected"
    } else {
        "Do not fail the commit yet; repeat on the same runner and use the median confirmation result"
    }
}
$result | ConvertTo-Json -Depth 8
if ($findings.Count -ne 0) { exit 2 }
