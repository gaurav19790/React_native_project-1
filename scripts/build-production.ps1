param([int]$VersionCode = 16, [string]$VersionName = '1.0.11', [switch]$SkipOptimization)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:TEMP='D:\codex-builds\gymcoach-temp'; $env:TMP=$env:TEMP
$env:npm_config_cache='D:\codex-builds\npm-cache'
$env:EXPO_NO_TELEMETRY='1'; $env:EXPO_OFFLINE='1'; $env:CI='1'
$env:ANDROID_HOME='D:\codex-builds\android-sdk'; $env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:ANDROID_USER_HOME='D:\codex-builds\android-user'
$env:GRADLE_USER_HOME='D:\codex-builds\gymcoach-gradle'
$env:JAVA_HOME='D:\codex-builds\jdk21\jdk-21.0.13.1+2'; $env:PATH="$env:JAVA_HOME\bin;$env:PATH"
$env:JAVA_TOOL_OPTIONS='-Djava.io.tmpdir=D:\codex-builds\gymcoach-temp -XX:ActiveProcessorCount=2'
$env:CMAKE_BUILD_PARALLEL_LEVEL='1'
$env:GRADLE_OPTS='-Dorg.gradle.internal.http.connectionTimeout=20000 -Dorg.gradle.internal.http.socketTimeout=30000'
$profile=(Get-Content eas.json -Raw | ConvertFrom-Json).build.'firebase-play-internal'
$profile.env.PSObject.Properties | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name,[string]$_.Value,'Process') }
$credentials=(Get-Content credentials.json -Raw | ConvertFrom-Json).android.keystore
$store='D:\download 1\@gaurav19790__gymcoach-keystore-backup\@gaurav19790__gymcoach-keystore.bak.jks'
if (-not (Test-Path -LiteralPath $store)) { throw 'Verified upload keystore is missing.' }
$source=Get-Content android/app/build.gradle -Raw
if ($source -notmatch "applicationId 'com.gaurav19790.gymcoach'" -or $source -notmatch 'signingConfig signingConfigs.release') { throw 'Production application/signing configuration mismatch.' }
$sdk=Get-Content android/app/google-services.json -Raw | ConvertFrom-Json
if ($sdk.project_info.project_id -ne 'gymcoach-19790-prod') { throw 'Expected production Firebase registration.' }
$source=$source -replace 'versionCode \d+', "versionCode $VersionCode"
$source=$source -replace 'versionName "[^"]+"', "versionName `"$VersionName`""
$source=$source -replace 'CMAKE_OBJECT_PATH_MAX=210', 'CMAKE_OBJECT_PATH_MAX=250'
if ($source -ne [System.IO.File]::ReadAllText((Join-Path (Get-Location) 'android/app/build.gradle'))) {
  [System.IO.File]::WriteAllText((Join-Path (Get-Location) 'android/app/build.gradle'), $source)
}
$env:GYMCOACH_RELEASE_STORE_FILE=$store
$env:GYMCOACH_RELEASE_STORE_PASSWORD=$credentials.keystorePassword
$env:GYMCOACH_RELEASE_KEY_ALIAS=$credentials.keyAlias
$env:GYMCOACH_RELEASE_KEY_PASSWORD=$credentials.keyPassword
$log="artifacts/qa/production-$VersionCode-build.log"
try {
  Push-Location android
  try {
    $optimizationArgs = @()
    if ($SkipOptimization) { $optimizationArgs = @('-Pandroid.enableMinifyInReleaseBuilds=false', '-Pandroid.enableShrinkResourcesInReleaseBuilds=false') }
    $ErrorActionPreference = 'Continue'
    & ./gradlew.bat :app:bundleRelease --no-daemon --max-workers=1 --no-parallel --console=plain @optimizationArgs 2>&1 | ForEach-Object { $_.ToString() } | Out-File "../$log" -Encoding utf8
    $result=$LASTEXITCODE
    $ErrorActionPreference = 'Stop'
  } finally { Pop-Location }
  if ($result -ne 0) { Get-Content $log -Tail 30; throw "Android build failed; see $log" }
  $destination="artifacts/GymCoach-$VersionName-$VersionCode-Production.aab"
  Copy-Item -LiteralPath android/app/build/outputs/bundle/release/app-release.aab -Destination $destination
  & python scripts/verify-android-bundle.py $destination --version-code $VersionCode --version-name $VersionName
  if ($LASTEXITCODE -ne 0) { throw 'Bundle validation failed.' }
  Write-Output "Verified production AAB: $destination"
} finally {
  foreach ($name in @('GYMCOACH_RELEASE_STORE_FILE','GYMCOACH_RELEASE_STORE_PASSWORD','GYMCOACH_RELEASE_KEY_ALIAS','GYMCOACH_RELEASE_KEY_PASSWORD')) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
}
