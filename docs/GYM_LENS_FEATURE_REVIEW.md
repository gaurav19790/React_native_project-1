# Gym Lens feature review and GymCoach delivery map

Reference: [Gym Lens: AI Form Check Coach](https://play.google.com/store/apps/details?id=com.gymlens.app), installed package `com.gymlens.app`. This report records directly observed screens; it does not certify AI accuracy or paid service delivery.

## Review completed on the owner's phone

The owner reset Gym Lens and selected only `GymCoach-review-pushup.jpg`, our public Unlicense exercise reference, for one free photo scan. No personal image, video, purchase, discount spin or account reset was performed by us. Competitor screenshots and assets remain private review artifacts and are not incorporated into GymCoach.

| Area | Observed behavior |
| --- | --- |
| Onboarding | Brand introduction; choose exercise, capture and analyze flow; score/feedback/progress explanation; free scans, rewarded scan and subscription explanation; notification permission prompt after finishing. |
| Home | Remaining scan balance, subscription promotion, image grid with difficulty badges, scan statistics and Home/History/Progress/Settings navigation. |
| Catalog | 25 movements: squat, deadlift, push-up, bench press, plank, lunge, overhead press, bicep curl, pull-up, burpee, sit-up, bent-over row, Romanian deadlift, hip thrust, Bulgarian split squat, leg press, calf raise, lat pulldown, seated cable row, face pull, tricep dips, lateral raise, hanging leg raise, mountain climbers and kettlebell swing. |
| Scan setup | Exercise-specific framing/lighting tips and checkpoints; camera/gallery; optional 30-second video entry; Analyze action. Video entry opened a video picker; no video analysis was submitted. |
| Photo result | The staged push-up reference returned 95/100, correct-observation cards, improvement tips, priority correction, risk/skill labels and Scan Again. This establishes interface behavior only. A still photo cannot establish every movement phase or injury safety. |
| Quota | Free balance decreased from 3 to 2 after the sample. Reset timing and rewarded-ad delivery were not verified. |
| History | Saved sample card with exercise, score, summary and date; selection mode shows Select All and Cancel. No history deletion performed. |
| Progress | Total, average, best, streak and per-exercise summaries reflected the sample and survived reopening. Storage architecture was not inspected. |
| Paywall | Annual/quarterly cards, promotional countdown, restore and renewal/cancellation disclosure. Displayed local amounts included annual INR 9,100 / INR 4,550 and quarterly INR 3,400 alongside USD prices. No Play checkout was opened, so actual billing prices are unverified. |
| Plan details | Selected annual offer listed 280+ photo scans/year and 100+ video checks/year, all 25 exercises and feedback. The broader unlimited headline should not be copied as a promise. |
| Other | Reminder toggle/time and battery guidance; discount-spin promotion observed but not used. No onboarding replay control found. |

## Original GymCoach implementation

| Feature | Current delivery / limit |
| --- | --- |
| Welcome and setup | Original three-page benefit tour plus personal onboarding; read-only replay from Profile. No competitor text or artwork reused. |
| Exercise discovery | Existing licensed 868-exercise reference catalog; image cards in the supported camera exercise picker. Camera support is limited to explicitly supported movements, not all 25. |
| Workout plan | Ordered six-movement strength sessions; seven for advanced longer sessions, equipment substitutions, warm-up/cooldown and recovery days. |
| Account controls | Visible sign out/switch account and onboarding preview; no customer demo access. |
| Nutrition | Calorie/macronutrient dashboard, meal cards, library/manual logging and durable meal saves. Cloud photo analysis remains off. |
| Progress / subscription | Free 7-day summaries and 3 custom routines; Coach Plus 30/90-day summaries, up to 50 routines and ad removal. Real Play billing still requires sandbox verification. |
| Ads | Free-user banner/interstitial/rewarded integration with consent and frequency gates; earned reward remains the owner's chosen 30 minutes ad-free. Native delivery and purchase-based removal need final tests. |
| Form / counting | On-device supported counters and visible movement cues exist. Physical accuracy validation remains open. No fabricated photo score or injury certification. |
| Cloud photo/video coaching | Not implemented as a live service. Provider access, secure backend, consent, quality evaluation and spending controls required. Future proposed INR 1,000/month is not authorization to enable billing. |
| Remaining parity | Cloud scans/quotas, scan-result history, longitudinal scan comparisons, broader validated exercise coverage, reminder delivery and optional video analysis remain future work. Automatic exercise recognition is not claimed. |

Next: complete the Android increment test, then choose a provider using the benchmark and safeguards in [AI budget plan](AI_BUDGET_MODEL_PLAN.md). Public release remains gated by store purchase/ad tests and production configuration checks.
