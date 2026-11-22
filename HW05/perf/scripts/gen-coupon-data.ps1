param(
    [ValidateRange(1, 1000000)]
    [int]$Count = 1000,
    [string]$OutputPath = "",
    [ValidatePattern('^\d{4}-\d{2}-\d{2}$')]
    [string]$ExpiryDate = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    $OutputPath = Join-Path $repoRoot "perf/data/coupons.csv"
}

$outputDirectory = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null
$expiry = if ([string]::IsNullOrWhiteSpace($ExpiryDate)) {
    (Get-Date).AddYears(1).ToString("yyyy-MM-dd")
} else {
    $ExpiryDate
}

1..$Count | ForEach-Object {
    [pscustomobject][ordered]@{
        couponSuffix = $_.ToString("D7")
        type = if ($_ % 2 -eq 0) { "fixed" } else { "percent" }
        discountValue = if ($_ % 2 -eq 0) { 10000 } else { 10 }
        minOrderAmount = 100000
        expiredAt = $expiry
        maxUsesPerUser = 1
    }
} | Export-Csv -LiteralPath $OutputPath -NoTypeInformation -Encoding utf8

Write-Output "Generated $Count collision-free coupon rows at $OutputPath"
