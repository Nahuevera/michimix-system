# Script de Pruebas del Auth Service para Windows PowerShell

$BaseUrl = "http://localhost:3001"

Write-Host "======================================" -ForegroundColor Blue
Write-Host "  Auth Service - Suite de Pruebas" -ForegroundColor Blue
Write-Host "======================================" -ForegroundColor Blue
Write-Host ""

# 1. Health Check
Write-Host "1. Probando Health Check..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
    $response | ConvertTo-Json -Depth 10
    Write-Host "OK - Servicio funcionando" -ForegroundColor Green
} catch {
    Write-Host "ERROR - Servicio no responde" -ForegroundColor Red
    Write-Host "Asegurate de que el servicio este corriendo con: npm run dev" -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# 2. Registrar Usuario
Write-Host "2. Registrando nuevo usuario..." -ForegroundColor Cyan
$timestamp = [int][double]::Parse((Get-Date -UFormat %s))
$email = "test-$timestamp@example.com"

$registerBody = @{
    email = $email
    password = "password123"
    role = "SELLER"
} | ConvertTo-Json

try {
    $registerResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/register" -Method Post -Body $registerBody -ContentType "application/json"
    $registerResponse | ConvertTo-Json -Depth 10
    
    $accessToken = $registerResponse.data.accessToken
    $refreshToken = $registerResponse.data.refreshToken
    
    Write-Host "OK - Usuario registrado: $email" -ForegroundColor Green
} catch {
    Write-Host "ERROR al registrar usuario" -ForegroundColor Red
    $_.Exception.Message
}
Write-Host ""

# 3. Login
Write-Host "3. Probando Login..." -ForegroundColor Cyan
$loginBody = @{
    email = $email
    password = "password123"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
    $loginResponse | ConvertTo-Json -Depth 10
    
    $accessToken = $loginResponse.data.accessToken
    Write-Host "OK - Login exitoso" -ForegroundColor Green
} catch {
    Write-Host "ERROR en login" -ForegroundColor Red
}
Write-Host ""

# 4. Obtener Perfil
Write-Host "4. Obteniendo perfil del usuario..." -ForegroundColor Cyan
$headers = @{
    Authorization = "Bearer $accessToken"
}

try {
    $meResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/me" -Method Get -Headers $headers
    $meResponse | ConvertTo-Json -Depth 10
    Write-Host "OK - Perfil obtenido" -ForegroundColor Green
} catch {
    Write-Host "ERROR al obtener perfil" -ForegroundColor Red
}
Write-Host ""

# 5. Refresh Token
Write-Host "5. Renovando Access Token..." -ForegroundColor Cyan
$refreshBody = @{
    refreshToken = $refreshToken
} | ConvertTo-Json

try {
    $refreshResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/refresh" -Method Post -Body $refreshBody -ContentType "application/json"
    $refreshResponse | ConvertTo-Json -Depth 10
    Write-Host "OK - Token renovado" -ForegroundColor Green
} catch {
    Write-Host "ERROR al renovar token" -ForegroundColor Red
}
Write-Host ""

# 6. Cambiar Contraseña
Write-Host "6. Cambiando contraseña..." -ForegroundColor Cyan
$changePwdBody = @{
    oldPassword = "password123"
    newPassword = "newpassword456"
} | ConvertTo-Json

try {
    $changePwdResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/change-password" -Method Put -Body $changePwdBody -ContentType "application/json" -Headers $headers
    $changePwdResponse | ConvertTo-Json -Depth 10
    Write-Host "OK - Contraseña cambiada" -ForegroundColor Green
} catch {
    Write-Host "ERROR al cambiar contraseña" -ForegroundColor Red
}
Write-Host ""

# 7. Validaciones (deben fallar)
Write-Host "7. Probando validaciones..." -ForegroundColor Cyan

Write-Host "  -> Email invalido:" -ForegroundColor Yellow
$invalidEmailBody = @{
    email = "invalid-email"
    password = "password123"
} | ConvertTo-Json

try {
    Invoke-RestMethod -Uri "$BaseUrl/api/auth/register" -Method Post -Body $invalidEmailBody -ContentType "application/json" -ErrorAction Stop
} catch {
    Write-Host "  OK - Validacion funciona correctamente" -ForegroundColor Green
}

Write-Host "  -> Contraseña muy corta:" -ForegroundColor Yellow
$shortPwdBody = @{
    email = "test@example.com"
    password = "123"
} | ConvertTo-Json

try {
    Invoke-RestMethod -Uri "$BaseUrl/api/auth/register" -Method Post -Body $shortPwdBody -ContentType "application/json" -ErrorAction Stop
} catch {
    Write-Host "  OK - Validacion funciona correctamente" -ForegroundColor Green
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Blue
Write-Host "  Suite de Pruebas Completada" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Blue
Write-Host ""
Write-Host "Para ejecutar tests automatizados:" -ForegroundColor Cyan
Write-Host "  cd services/auth-service" -ForegroundColor Yellow
Write-Host "  npm test" -ForegroundColor Yellow
Write-Host ""