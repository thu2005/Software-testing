param(
    [string]$BaseUrl = "http://localhost:3000",
    [Parameter(Mandatory = $true)]
    [string]$AdminEmail,
    [Parameter(Mandatory = $true)]
    [string]$AdminPassword,
    [Parameter(Mandatory = $true)]
    [string]$UserEmail,
    [Parameter(Mandatory = $true)]
    [string]$UserPassword,
    [string]$EvidencePath = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($EvidencePath)) {
    $repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    $EvidencePath = Join-Path $repoRoot "perf/results/smoke/m1-admin-authorization.json"
}

$evidenceDirectory = Split-Path -Parent $EvidencePath
New-Item -ItemType Directory -Force -Path $evidenceDirectory | Out-Null
$couponCode = "H5AUTH$((Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss'))$((Get-Random -Minimum 1000 -Maximum 9999))"
$createdId = $null
$cleanupVerified = $false

function Invoke-Login {
    param([string]$Email, [string]$Password)
    $body = @{ email = $Email; password = $Password } | ConvertTo-Json
    Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/login" -ContentType "application/json" -Body $body
}

try {
    $userLogin = Invoke-Login -Email $UserEmail -Password $UserPassword
    if ($userLogin.user.role -eq "admin") {
        throw "The negative-test account unexpectedly has the admin role."
    }

    $userHeaders = @{ Authorization = "Bearer $($userLogin.token)" }
    $createBody = @{
        code = $couponCode
        type = "percent"
        discount_value = 10
        min_order_amount = 100000
        expired_at = (Get-Date).AddYears(1).ToString("yyyy-MM-dd")
        max_uses_per_user = 1
    } | ConvertTo-Json

    $statusCode = $null
    $responseBody = $null
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$BaseUrl/api/admin/coupons" -Headers $userHeaders -ContentType "application/json" -Body $createBody
        $statusCode = [int]$response.StatusCode
        $responseBody = $response.Content
        $parsed = $response.Content | ConvertFrom-Json
        if ($parsed.id) { $createdId = [int]$parsed.id }
    }
    catch {
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }
        else {
            throw
        }
    }

    if ($createdId) {
        $adminLogin = Invoke-Login -Email $AdminEmail -Password $AdminPassword
        $adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }
        Invoke-RestMethod -Method Delete -Uri "$BaseUrl/api/admin/coupons/$createdId" -Headers $adminHeaders | Out-Null
        $coupons = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/coupons" -Headers $adminHeaders
        $couponsJson = $coupons | ConvertTo-Json -Depth 5
        $cleanupVerified = $couponsJson -notmatch [regex]::Escape($couponCode)
    }
    else {
        $cleanupVerified = $true
    }

    $passed = $statusCode -in @(401, 403)
    $evidence = [ordered]@{
        executedAt = (Get-Date).ToString("o")
        baseUrl = $BaseUrl
        accountRole = $userLogin.user.role
        request = "POST /api/admin/coupons"
        expectedStatus = "401 or 403"
        actualStatus = $statusCode
        responseBody = $responseBody
        createdCouponId = $createdId
        cleanupVerified = $cleanupVerified
        result = if ($passed) { "PASS" } else { "FAIL_ACCESS_CONTROL" }
    }
    $evidence | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $EvidencePath -Encoding utf8

    if ($passed) {
        Write-Output "PASS: non-admin coupon mutation was rejected with HTTP $statusCode."
    }
    else {
        Write-Output "FAIL_ACCESS_CONTROL: non-admin coupon mutation returned HTTP $statusCode."
    }
    Write-Output "Cleanup verified: $cleanupVerified"
    Write-Output "Evidence: $EvidencePath"
}
finally {
    if ($createdId -and -not $cleanupVerified) {
        Write-Warning "Coupon id $createdId may require manual cleanup."
    }
}
