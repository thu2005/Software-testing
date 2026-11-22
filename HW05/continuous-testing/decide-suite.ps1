param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("PullRequest", "MainPush", "Nightly", "Weekly", "Release", "ManualFull")]
    [string]$Event,

    [string[]]$ChangedPath = @(),

    [string]$PolicyPath = ""
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($PolicyPath)) {
    $PolicyPath = Join-Path $PSScriptRoot "policy.json"
}
$policy = Get-Content -Raw -LiteralPath $PolicyPath | ConvertFrom-Json
$paths = @($ChangedPath | ForEach-Object { $_.Replace("\", "/") })

function Test-AnyMatch {
    param([string[]]$Values, [object[]]$Patterns)
    foreach ($value in $Values) {
        foreach ($pattern in $Patterns) {
            if ($value -match [string]$pattern) { return $true }
        }
    }
    return $false
}

function Test-AllMatch {
    param([string[]]$Values, [object[]]$Patterns)
    if ($Values.Count -eq 0) { return $false }
    foreach ($value in $Values) {
        $matched = $false
        foreach ($pattern in $Patterns) {
            if ($value -match [string]$pattern) { $matched = $true; break }
        }
        if (-not $matched) { return $false }
    }
    return $true
}

$suites = @()
$reason = ""
$baselineEligible = $true

switch ($Event) {
    "MainPush" {
        $suites = @("Smoke", "Load")
        $reason = "Merged main-branch change requires stable-load regression coverage"
    }
    "Nightly" {
        $suites = @("Smoke", "Load")
        $reason = "Nightly stable-load regression check"
    }
    "Weekly" {
        $suites = @("Smoke", "Load", "Stress", "Spike", "Endurance")
        $reason = "Weekly full performance suite"
    }
    "Release" {
        $suites = @("Smoke", "Load", "Stress", "Spike", "Endurance")
        $reason = "Release candidate requires full performance evidence"
    }
    "ManualFull" {
        $suites = @("Smoke", "Load", "Stress", "Spike", "Endurance")
        $reason = "Explicit full-suite request"
    }
    default {
        if ($paths.Count -eq 0) {
            $suites = @("Smoke")
            $reason = "No changed-path metadata; fail safe with contract smoke"
        }
        elseif (Test-AllMatch $paths $policy.pathRules.docsOnly) {
            $suites = @()
            $reason = "Documentation-only change; no SUT performance path changed"
        }
        elseif (Test-AllMatch $paths $policy.pathRules.frontendOnly) {
            $suites = @("Smoke")
            $reason = "Frontend-only change; verify API contract but skip load generation"
        }
        elseif (Test-AnyMatch $paths $policy.pathRules.performanceHarness) {
            $suites = @("HarnessValidation", "Smoke", "Load")
            $reason = "Performance harness changed; validate it before comparing SUT metrics"
            $baselineEligible = $false
        }
        elseif (Test-AnyMatch $paths $policy.pathRules.crossCuttingHighRisk) {
            $suites = @("Smoke", "Load", "Stress")
            $reason = "Database/runtime/cross-cutting backend change has elevated concurrency risk"
        }
        elseif (Test-AnyMatch $paths $policy.pathRules.couponWorkflow) {
            $suites = @("Smoke", "Load")
            $reason = "Coupon/auth workflow changed; run stable-load regression"
        }
        elseif (Test-AnyMatch $paths $policy.pathRules.backend) {
            $suites = @("Smoke")
            $reason = "Backend changed outside the selected workflow; run contract smoke"
        }
        else {
            $suites = @("Smoke")
            $reason = "Unknown change scope; fail safe with contract smoke"
        }
    }
}

[pscustomobject][ordered]@{
    event = $Event
    changedPaths = $paths
    suites = $suites
    shouldRunPerformance = @($suites | Where-Object { $_ -in @("Load", "Stress", "Spike", "Endurance") }).Count -gt 0
    baselineEligible = $baselineEligible
    reason = $reason
} | ConvertTo-Json -Depth 5
