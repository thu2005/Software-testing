param(
    [string]$BaseUrl = "http://localhost:3000",
    [Parameter(Mandatory = $true)]
    [string]$AdminEmail,
    [Parameter(Mandatory = $true)]
    [string]$AdminPassword,
    [string]$EvidencePath = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($EvidencePath)) {
    $repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    $EvidencePath = Join-Path $repoRoot "perf/results/smoke/m1-coupon-smoke.json"
}

$evidenceDirectory = Split-Path -Parent $EvidencePath
New-Item -ItemType Directory -Force -Path $evidenceDirectory | Out-Null

$steps = [System.Collections.Generic.List[object]]::new()
$couponId = $null
$couponCode = "H5M1$((Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss'))$((Get-Random -Minimum 1000 -Maximum 9999))"
$headers = $null
$cleanupVerified = $false

function Invoke-MeasuredStep {
    param(
        [string]$Name,
        [scriptblock]$Action
    )

    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $result = & $Action
        $timer.Stop()
        $steps.Add([ordered]@{
            name = $Name
            success = $true
            elapsedMs = $timer.ElapsedMilliseconds
        })
        return $result
    }
    catch {
        $timer.Stop()
        $steps.Add([ordered]@{
            name = $Name
            success = $false
            elapsedMs = $timer.ElapsedMilliseconds
            error = $_.Exception.Message
        })
        throw
    }
}

try {
    $loginBody = @{
        email = $AdminEmail
        password = $AdminPassword
    } | ConvertTo-Json

    $loginResponse = Invoke-MeasuredStep -Name "POST /api/login" -Action {
        Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/login" -ContentType "application/json" -Body $loginBody
    }
    if ([string]::IsNullOrWhiteSpace($loginResponse.token)) {
        throw "Login response did not contain a JWT token."
    }

    $headers = @{ Authorization = "Bearer $($loginResponse.token)" }

    $before = @(Invoke-MeasuredStep -Name "GET /api/coupons (baseline)" -Action {
        Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/coupons" -Headers $headers
    })

    $createBody = @{
        code = $couponCode
        type = "percent"
        discount_value = 10
        min_order_amount = 100000
        expired_at = (Get-Date).AddYears(1).ToString("yyyy-MM-dd")
        max_uses_per_user = 1
    } | ConvertTo-Json

    $createResponse = Invoke-MeasuredStep -Name "POST /api/admin/coupons" -Action {
        Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/admin/coupons" -Headers $headers -ContentType "application/json" -Body $createBody
    }
    if (-not $createResponse.id) {
        throw "Create response did not contain JSON field 'id'."
    }
    $couponId = [int]$createResponse.id

    $afterCreate = @(Invoke-MeasuredStep -Name "GET /api/coupons (verify create)" -Action {
        Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/coupons" -Headers $headers
    })
    if (-not ($afterCreate | Where-Object { [int]$_.id -eq $couponId -and $_.code -eq $couponCode })) {
        throw "Created coupon was not present in the coupons list."
    }

    Invoke-MeasuredStep -Name "DELETE /api/admin/coupons/:id" -Action {
        Invoke-RestMethod -Method Delete -Uri "$BaseUrl/api/admin/coupons/$couponId" -Headers $headers
    } | Out-Null

    $afterDelete = @(Invoke-MeasuredStep -Name "GET /api/coupons (verify delete)" -Action {
        Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/coupons" -Headers $headers
    })
    if ($afterDelete | Where-Object { [int]$_.id -eq $couponId -or $_.code -eq $couponCode }) {
        throw "Deleted coupon was still present in the coupons list."
    }
    $cleanupVerified = $true

    $evidence = [ordered]@{
        executedAt = (Get-Date).ToString("o")
        baseUrl = $BaseUrl
        workflow = "Admin Login -> Coupons List -> Create Coupon -> Verify Coupons List -> Delete Coupon -> Verify Deletion"
        couponCode = $couponCode
        couponId = $couponId
        counts = [ordered]@{
            before = $before.Count
            afterCreate = $afterCreate.Count
            afterDelete = $afterDelete.Count
        }
        cleanupVerified = $cleanupVerified
        steps = $steps
        result = "PASS"
    }
    $evidence | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $EvidencePath -Encoding utf8
    Write-Output "PASS: coupon workflow completed and cleanup was verified."
    Write-Output "Evidence: $EvidencePath"
}
finally {
    if ($couponId -and -not $cleanupVerified -and $headers) {
        try {
            Invoke-RestMethod -Method Delete -Uri "$BaseUrl/api/admin/coupons/$couponId" -Headers $headers | Out-Null
            Write-Warning "Failure cleanup deleted coupon id $couponId."
        }
        catch {
            Write-Warning "Failure cleanup could not delete coupon id ${couponId}: $($_.Exception.Message)"
        }
    }
}
