$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not $env:XODO_RECIPIENT_EMAIL) { $env:XODO_RECIPIENT_EMAIL = Read-Host 'Correo de la destinataria' }
$securePassword = Read-Host 'Elige la contraseña temporal (no se mostrará)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:XODO_RECIPIENT_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  $keys = npx.cmd --yes supabase projects api-keys --reveal --output json | ConvertFrom-Json
  $env:XODO_RECIPIENT_SERVICE = ($keys | Where-Object name -eq 'service_role').api_key
  $env:XODO_RECIPIENT_URL = 'https://rzctvzobzxplebfoutvy.supabase.co'
  node scripts/setup-recipient.mjs
  if ($LASTEXITCODE -ne 0) { throw 'No se completó la creación de la cuenta.' }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:XODO_RECIPIENT_PASSWORD, Env:XODO_RECIPIENT_SERVICE, Env:XODO_RECIPIENT_URL, Env:XODO_RECIPIENT_EMAIL -ErrorAction SilentlyContinue
}
