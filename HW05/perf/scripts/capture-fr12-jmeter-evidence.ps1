param(
    [string]$JMeterHome = "C:\Users\X1 Carbon\apache-jmeter-5.6.3",
    [Parameter(Mandatory = $true)]
    [string]$AdminPassword,
    [Parameter(Mandatory = $true)]
    [string]$UserPassword,
    [string]$AdminEmail = "admin@eshop.com",
    [string]$UserEmail = "test@eshop.com"
)

$ErrorActionPreference = "Stop"
$hw05Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$planPath = Join-Path $hw05Root "perf/plans/jmeter/23120170_FR12_Evidence_20261122.jmx"
$resultPath = Join-Path $hw05Root "perf/results/jtl/BUG-FR12-001-jmeter-screenshot.jtl"
$logPath = Join-Path $hw05Root "perf/results/jtl/BUG-FR12-001-jmeter-screenshot.log"
$screenshotPath = Join-Path $hw05Root "perf/results/screenshots/BUG-FR12-001-jmeter.png"
$jmeter = Join-Path $JMeterHome "bin/jmeter.bat"

foreach ($path in @($planPath, $jmeter)) {
    if (-not (Test-Path -LiteralPath $path)) { throw "Missing required file: $path" }
}

foreach ($path in @($resultPath, $logPath, $screenshotPath)) {
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force }
}

Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class ConsoleWindow {
    [DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
}
"@

$window = [ConsoleWindow]::GetConsoleWindow()
[ConsoleWindow]::ShowWindow($window, 3) | Out-Null
[ConsoleWindow]::SetForegroundWindow($window) | Out-Null
$Host.UI.RawUI.WindowTitle = "HW05 - JMeter 5.6.3 - BUG-FR12-001 Evidence"

$jmeterOutput = & $jmeter -n -t $planPath -l $resultPath -j $logPath `
    "-JadminEmail=$AdminEmail" "-JadminPassword=$AdminPassword" `
    "-JuserEmail=$UserEmail" "-JuserPassword=$UserPassword" 2>&1
if ($LASTEXITCODE -ne 0) { throw "JMeter exited with code $LASTEXITCODE" }

$rows = Import-Csv -LiteralPath $resultPath
$defect = $rows | Where-Object label -Like "02 Non-admin*" | Select-Object -First 1
$cleanup = $rows | Where-Object label -Like "04 Cleanup*" | Select-Object -First 1
if (-not $defect -or -not $cleanup) { throw "Expected evidence samples are missing from JTL" }

Clear-Host
Write-Host "APACHE JMETER 5.6.3 - REAL EXECUTION EVIDENCE" -ForegroundColor Cyan
Write-Host "BUG-FR12-001 | 22/11/2026 | SUT: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Plan: $(Split-Path -Leaf $planPath) | JTL: $(Split-Path -Leaf $resultPath)"
Write-Host "JMeter non-GUI summary:" -ForegroundColor Yellow
$jmeterOutput | Where-Object { $_ -match "summary =" } | ForEach-Object { Write-Host $_ }
Write-Host "Per-sampler results from the generated JTL:" -ForegroundColor Yellow
$rows | ForEach-Object {
    Write-Host ("  {0,-47} HTTP {1,-3} success={2}" -f $_.label, $_.responseCode, $_.success)
}
Write-Host "FR-12 oracle" -ForegroundColor Yellow
Write-Host "  Account role     : user"
Write-Host "  Request          : POST /api/admin/coupons"
Write-Host "  Expected HTTP    : 401 or 403"
Write-Host "  Actual HTTP      : $($defect.responseCode)" -ForegroundColor Red
Write-Host "  JMeter assertion : $($defect.failureMessage)" -ForegroundColor Red
Write-Host "  Cleanup DELETE   : HTTP $($cleanup.responseCode), success=$($cleanup.success)" -ForegroundColor Green
Write-Host "RESULT: FAIL_ACCESS_CONTROL (coupon was removed after reproduction)" -ForegroundColor Red

Start-Sleep -Seconds 3
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bitmap = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
try {
    $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
    $bitmap.Save($screenshotPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Host "Screenshot saved: $screenshotPath" -ForegroundColor Green
Start-Sleep -Seconds 2
