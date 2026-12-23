$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not $env:XODO_ADMIN_EMAIL) { $env:XODO_ADMIN_EMAIL = Read-Host 'Correo de la cuenta administradora' }
$securePassword = Read-Host 'Elige una contraseña para Xodó (no se mostrará)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:XODO_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  $keys = npx.cmd --yes supabase projects api-keys --reveal --output json | ConvertFrom-Json
  $env:XODO_ADMIN_SERVICE = ($keys | Where-Object name -eq 'service_role').api_key
  $env:XODO_ADMIN_URL = 'https://rzctvzobzxplebfoutvy.supabase.co'
  node scripts/setup-admin.mjs
  if ($LASTEXITCODE -ne 0) { throw 'No se completó la creación de la cuenta.' }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:XODO_ADMIN_PASSWORD, Env:XODO_ADMIN_SERVICE, Env:XODO_ADMIN_URL, Env:XODO_ADMIN_EMAIL -ErrorAction SilentlyContinue
}
