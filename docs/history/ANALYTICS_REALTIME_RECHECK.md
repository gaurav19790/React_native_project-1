# Staging Analytics Realtime recheck

Observed directly on the connected Galaxy A04e and the owner's existing Firebase staging Realtime window.

## Results

- Installed staging native package: com.gaurav19790.gymcoach.foundation, version 1.0.8/code 13. It uses the current staging JavaScript through the local Metro server; this was not an installation of production AAB 14.
- SDK measurement_enabled and measurement_enabled_from_api were already true. Existing analytics consent was granted; no consent preference was changed during this check.
- The browser was already on the correct GymCoach Staging Android stream, linked Analytics property 572049049. Initial visible active-user counts were zero.
- Opened the Workout tab using the existing navigation. Native SDK logged the Workout screen_view, previous screen Today, and engagement time. Google Play Services processed the event with the expected staging Firebase app ID. No names, fitness measurements, email addresses or media were sent in custom event parameters.
- Rechecked the live dashboard: 1 active user in the last 30 minutes and 1 in the last 5 minutes. Visually confirmed both values in a screenshot displayed during the task. The report updated without any application code, API-key, Firebase linkage, consent or filtering change.
- Device UTC time matched the Google HTTPS response date and the laptop UTC clock. Debug Analytics mode was not enabled, so the Realtime check used ordinary collection. SDK diagnostics also showed normal batching/upload scheduling; this is not an exact online-account presence service.

The historical reason for the earlier zero is not proven by this check. The reproduction shows collection and staging Realtime now working; a logged-in or installed app alone does not guarantee a recent active-user count. Do not claim a repaired API-key defect or a new release was required.

## Cleanup and boundaries

Temporarily enabled FA and FA-SVC diagnostic logging only, then restored both original empty property values. The debug package property remained empty. No account logout, data reset, purchase, reinstall, provider configuration change or production rollout was performed. The production AAB and verification report are unchanged.

A separate known gap remains for fresh installations: collection is off by default and version 14 removed the prior opt-in switch. Existing opted-in devices such as this phone retain consent. A suitable replacement choice flow is needed before expecting participation from new installations; this verification did not silently enable tracking for them. General analytics coverage and an admin portal remain separate work.
