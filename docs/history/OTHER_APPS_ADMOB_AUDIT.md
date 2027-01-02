# Other apps: policy and AdMob audit

Shared wallpaper/LeafLens policies are published at https://gymcoach-19790-prod.web.app/apps/privacy.html, /apps/terms.html and /apps/delete-account.html. They distinguish wallpaper storage/downloads from LeafLens accounts, photos, cloud analysis and subscriptions. GymCoach retains its separate policies; its existing public files were preserved byte for byte during this deployment.

The shared privacy URL was saved for the eight other AdMob entries: both Solo Leveling apps, BTS, both Hanuman entries, Krishna Wallpaper, LeafLens and Lord Krishna. A subsequent dashboard view showed Developer apps — European consent Published for eight apps, with GymCoach's separate message also Published. Automated publication was rejected by approval review because selected-app scope could not be verified; a subsequent selected-state control action was also rejected. Neither was bypassed. The actor responsible for the later Published state was not established, so this report records observed status rather than attributing that publication to automation.

Unresolved limitations:

- The installed Lord Krishna APK uses publisher 8977761911599628, whereas this dashboard belongs to 1350477690991328. Dashboard policy changes cannot replace an App ID compiled into an APK; the correct source/release must be established before changing it.
- BTS and both unlinked Hanuman entries still need listing/package confirmation and any required AdMob review. Two Hanuman entries were marked Requires review/Limited serving; one has no units.
- Reviewed wallpaper sources initialize ads without a verified primary consent flow and contain outdated policy links. These require separate client updates. Exact source-to-binary matching is incomplete for some entries.
- LeafLens has a consent manager, but its client privacy link still needs a future source update. No other app was rebuilt, and no claim is made that ads serve in every app or region.

Evidence: artifacts/qa/other-installed-admob-ids.json, other-app-policy-catalog.json, portfolio-policies-live.json and portfolio-hosting-deployment.log. Source inspection was representative; unknown packages/features were not asserted as confirmed.
