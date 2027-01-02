# Firebase-managed tester access

Requested scope: four or five designated test accounts, supported in GymCoach Test and production. Account addresses are still required; no tester access has been granted.

Implementation is now prepared and unit-checked. See [setup and activation status](../setup/FIREBASE_TESTER_ACCESS.md). Actual Firebase assignment, administrator-credential availability and on-device tester verification remain pending.

Use server-assigned Firebase Auth custom claims tied to the verified user UID. Do not place an email allowlist or privileged key in the mobile app. Privileged assignment must preserve any unrelated existing claims. Both Firebase projects require their own account lookup and claim assignment. Reference: https://firebase.google.com/docs/auth/admin/custom-claims .

Tester access should unlock implemented premium features and remove ads without creating a fake Google Play subscription or RevenueCat purchase. Profile should clearly say Tester access. Test-account classification should be available to future admin reporting and kept separate from paying customers.

Authentication, account ownership, single-device sessions, data validation, consent and project-wide AI spending controls remain enforced. Globally disabled or undeployed features cannot be activated merely by granting a tester claim. AI-enabled release configuration and backend availability remain separate requirements.

Before activation: supply the designated email addresses, resolve each to its Firebase UID in each project, implement and test grant/revocation behavior, verify cross-account isolation, and test ad removal and premium access on the phone. No passwords or verification codes are needed in chat.
