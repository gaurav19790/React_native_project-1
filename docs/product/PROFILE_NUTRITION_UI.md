# Profile and nutrition dashboard update

Profile now starts with an identity card, fitness goal, current/target weight and training schedule. Four settings cards separate Personal details, Training preferences, Nutrition targets and Account & privacy. Personal details opens by default; account, subscription and deletion controls remain under Account & privacy. Existing profile validation and saving remain in use.

Food now opens with the selected day, calorie progress ring, macro progress and three actions: Scan food, Food library and Quick log. Meals have grouped cards with edit/remove and add-meal actions. Longer nutrition guidance expands on demand. Entry and portion review open in a separate editor so the dashboard stays short. Cancelling an entry does not log it; successful saving returns to the dashboard. Editing updates the original entry. Existing calorie/portion calculations and account-scoped storage are retained.

## Food scanning scope

The owner's ₹0 cloud/AI budget still applies. Scan food is a prominent entry to local photo review, with a visible “Photo review · AI off” label. Automatic recognition and calorie estimation are unavailable in this release. The screen offers food-library search and manual nutrition entry. AI analysis/consent controls are hidden while AI is disabled. Photos are not added to the diary or sent to an AI service in this mode. This is not a claim that automated food recognition has been implemented or validated.

## Verification

TypeScript, lint and all 80 existing unit tests passed. Foundation, repository-secret and store-metadata checks passed. The complete full-mode browser suite passed: 44 tests, with four core-only cases intentionally skipped. This covers the new screen layouts, selected preferences, cancellation, portion scaling, edit-without-duplication, day navigation, persistence and local photo review without AI network requests. The isolated Android build finished and installed; native results are recorded below. No production deployment or Play rollout is included in this increment.


## Mobile previews

Automated web staging-fixture data only; no user photos or account data appear in these previews. The fixture-only local demo label is not available in customer Android/iOS builds. These are review images, not Play Store screenshots. Current increment status: [session and membership checks](../history/SESSION_MEMBERSHIP_RELEASE_CHECK.md).

![Profile overview](../previews/profile-dashboard-mobile.png)

![Nutrition dashboard](../previews/nutrition-dashboard-mobile.png)


Both GitHub quality runs for review commit 98871ef passed, including Firebase rules/customer checks, full-mode browser tests, Android/iOS JavaScript exports and core-mode route checks. Android build 3787ecce-7427-4aa7-a71c-38500a5a4d7a packages app source 71be721; the later commit changes only the core-release test. The build passed signer/package/API 36/16 KB ZIP and 37 native-library ELF alignment checks and installed over GymCoach Test.


## Native checks

Using a generated staging-only identity, the new Profile overview and all four settings cards were observed. Training experience was changed; the cloud snapshot advanced from revision 1 to 2. Nutrition preferences and estimated daily targets were reachable. The Food dashboard showed the calorie ring, macros, all three actions and meal cards. No owner account/data was edited, and no camera media was captured.

After the owner returned the phone to GymCoach Test, native scan-entry/manual logging saved a 180-kcal sample meal. Editing it to two portions of 200 kcal produced 400 kcal and one cloud meal; it persisted after sync and cold restart. An earlier immediate force-stop before the asynchronous write completed reverted that edit. This led to the durable-save fix documented in [current session checks](../history/SESSION_MEMBERSHIP_RELEASE_CHECK.md); that fix requires a new native build. The disposable account/documents were removed and local sign-out was subsequently verified manually. Temporary USB keep-awake remains active for the ongoing owner-session verification and must be restored at its end.
