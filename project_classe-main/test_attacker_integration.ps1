# Test script for Attacker Agent Integration (PowerShell)
# Run this after starting the Django server

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Attacker Agent Integration Test Suite" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$BaseUrl = "http://localhost:8000/api/v1/attacker"

# Test 1: Health Check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
Write-Host "--------------------" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$BaseUrl/health/" -Method Get
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

# Test 2: List All Patterns
Write-Host "Test 2: List All Attack Patterns" -ForegroundColor Yellow
Write-Host "--------------------------------" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$BaseUrl/patterns/" -Method Get
$response | ConvertTo-Json -Depth 10 | Select-Object -First 50
Write-Host ""
Write-Host ""

# Test 3: Filter by Category
Write-Host "Test 3: Filter by Category (data_exfiltration)" -ForegroundColor Yellow
Write-Host "----------------------------------------------" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$BaseUrl/patterns/?category=data_exfiltration" -Method Get
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

# Test 4: Inject Attack
Write-Host "Test 4: Inject Attack" -ForegroundColor Yellow
Write-Host "--------------------" -ForegroundColor Yellow
$body = @{
    attack_id = "cert_r42_s1_aam0658"
    user_id = "alice"
    device_id = "PC-001"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$BaseUrl/inject/" -Method Post -Body $body -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

# Test 5: Get Statistics
Write-Host "Test 5: Get Statistics" -ForegroundColor Yellow
Write-Host "---------------------" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$BaseUrl/stats/" -Method Get
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

# Test 6: Get History
Write-Host "Test 6: Get Attack History" -ForegroundColor Yellow
Write-Host "-------------------------" -ForegroundColor Yellow
$response = Invoke-RestMethod -Uri "$BaseUrl/history/?limit=10" -Method Get
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

# Test 7: Verify Events Stored
Write-Host "Test 7: Verify Events in Data Agent Storage" -ForegroundColor Yellow
Write-Host "-------------------------------------------" -ForegroundColor Yellow
$body = @{
    filters = @{
        is_simulated = $true
    }
    limit = 5
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/data/query/" -Method Post -Body $body -ContentType "application/json"
$response | ConvertTo-Json -Depth 10
Write-Host ""
Write-Host ""

Write-Host "==========================================" -ForegroundColor Green
Write-Host "Test Suite Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "If all tests passed, the integration is working correctly!" -ForegroundColor Green
Write-Host ""
