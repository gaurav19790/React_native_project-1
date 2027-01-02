param([int]$VersionCode = 16, [string]$VersionName = '1.0.11')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$statusPath = "artifacts/qa/production-$VersionCode-job.json"
$started = (Get-Date).ToUniversalTime().ToString('o')
@{ status='running'; startedAt=$started; pid=$PID } | ConvertTo-Json | Set-Content $statusPath
Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class GymCoachBuildPower {
  [DllImport("kernel32.dll")]
  public static extern uint SetThreadExecutionState(uint flags);
}
'@
$priorPower = [GymCoachBuildPower]::SetThreadExecutionState(0x80000001u)
try {
  & "$PSScriptRoot/build-production.ps1" -VersionCode $VersionCode -VersionName $VersionName -SkipOptimization
  @{ status='verified'; startedAt=$started; finishedAt=(Get-Date).ToUniversalTime().ToString('o'); artifact="artifacts/GymCoach-$VersionName-$VersionCode-Production.aab" } | ConvertTo-Json | Set-Content $statusPath
} catch {
  @{ status='failed'; startedAt=$started; finishedAt=(Get-Date).ToUniversalTime().ToString('o'); error=$_.Exception.Message } | ConvertTo-Json | Set-Content $statusPath
  throw
} finally {
  if ($priorPower) { [void][GymCoachBuildPower]::SetThreadExecutionState($priorPower) }
}
