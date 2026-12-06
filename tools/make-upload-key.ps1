# Creates your Google Play upload key (one time only) and the file Gradle reads to sign release builds.
# keytool asks you for a password and your name. Pick a strong password and keep it somewhere safe:
# you need this key and password for every future update of the app.
# Run from the project folder:  powershell -ExecutionPolicy Bypass -File tools\make-upload-key.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$keystore = Join-Path $root "android\daily-meal-upload.jks"
if (Test-Path $keystore) { Write-Host "An upload key already exists at $keystore - not overwriting it."; exit 1 }

$keytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"
& $keytool -genkeypair -v -keystore $keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$secure = Read-Host "Type the same keystore password again so Gradle can sign builds" -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
@"
storeFile=daily-meal-upload.jks
storePassword=$plain
keyAlias=upload
keyPassword=$plain
"@ | Set-Content -Encoding ascii (Join-Path $root "android\keystore.properties")

Write-Host ""
Write-Host "Done. Back up android\daily-meal-upload.jks and your password (for example in a password manager)."
Write-Host "Both are excluded from git by .gitignore. Now build the store file with:  npm run android:bundle"
