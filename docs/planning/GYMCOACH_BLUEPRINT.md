# GymCoach AI Product Blueprint

> Historical product direction from the local MVP. For the implemented SaaS upgrade, current architecture, and setup instructions, see [the component guide](../COMPONENT_GUIDE.md) and [project overview](../../README.md). The “current baseline” and “later” sections below describe the pre-upgrade app.

## Product direction

**Positioning:** GymCoach is a simple, India-first fitness coach that brings workouts, everyday nutrition, and progress into one practical plan.

**Promise:** A clear next step for every workout and meal, shaped around the person's goal, schedule, equipment, and food preferences.

**Brand line:** Your body. Your goals. Your coach.

### Starting decisions

| Question | Direction for the first release |
| --- | --- |
| Who it serves | Indian beginners and intermediate gym-goers focused on fat loss, muscle gain, or consistent general fitness |
| Design | Premium, light, uncluttered UI with short instructions and one main action per screen |
| Main selling feature | A personal training and nutrition plan that adapts to a user's profile and logged progress |
| Budget | Near-zero initially; local-first features first, paid AI and infrastructure only after validating usage |

These are starting assumptions based on the app's current Indian meal data and sample profile. The product should remain usable by people outside India and by people with different goals.

## Product principles

1. Make the next action obvious. A user should quickly know what to train, what to log, and what to do next.
2. Make coaching personal. Use age, measurements, goals, experience, available days, location, equipment, diet, and progress.
3. Keep estimates honest. Label calorie, macro, body-composition, and AI outputs as estimates; make portions and assumptions visible.
4. Let users control sensitive information. Progress photos are optional, private by default, and never included in a share card without an explicit choice.
5. Give useful value before monetizing. Core logging and basic plans stay available for free.

## First-release experience

1. **Onboarding:** Ask for goal, age, height, current and target weight, experience, training days, session length, location, activity, and diet preference.
2. **Personal plan:** Build a starter workout schedule and meal suggestions from the profile and the plan catalog.
3. **Today dashboard:** Show today's workout, calorie target, food log, and a short progress summary.
4. **Workout:** Let users choose a workout day and focus, see exercises and rest guidance, mark exercises complete, and mark the session done.
5. **Food:** Log suggested meals and track estimated calories and macros. Offer manual food entry before adding image recognition.
6. **Progress:** Record weight and workout history; show weekly activity and longer-term trends.
7. **Share:** Offer an optional branded card for a workout or challenge milestone. Exclude weight, photos, and health data by default.

## Development roadmap

### P0 — Reliable personal coach foundation

- Finish onboarding and profile editing with validation and persistent settings.
- Generate a safe, understandable starter workout and nutrition target from user inputs.
- Allow users to choose, replace, and complete their own exercises.
- Keep workout, meal, weight, and goal history consistent across local dates and time zones.
- Clearly mark estimated calories and macros; allow portions and logged values to be corrected.
- Add empty states, recovery from invalid saved data, and a way to edit or undo logs.

### P1 — Engagement and sharing

- Expand the initial 30-day challenge with configurable habits, rest-day rules, and more detailed milestone reporting.
- Streaks and milestone badges based on completed workouts and logged habits.
- Add branded image cards for workout and challenge milestones; the current MVP shares a privacy-safe milestone message.
- Better progress charts for workout consistency, strength, body weight, and measurements.
- Affordable Indian meal swaps based on diet preference, allergies, region, and budget.

### P2 — AI and camera features

- Food photo assistance that proposes a food and portion estimate, then requires user review before logging.
- A coach that answers questions using the user's plan and logged progress, with clear limits and no medical diagnosis.
- Exercise form feedback beginning with a small number of supported movements and a visible confidence score.
- Optional progress-photo comparisons with private, user-controlled storage and deletion.

### Later — Community and monetization

- Friend challenges and leaderboards only after the individual experience is useful and reliable.
- Referral rewards after the app has a strong activation and retention loop.
- Freemium limits for costly AI features; keep basic workout, food, and progress tracking free.
- Avoid paywalls that prevent users from accessing their own history or completing a basic plan.

## MVP scope and current baseline

The current Expo MVP already includes:

- Paged onboarding and editable profile inputs.
- Goal-based workout and meal suggestions from the supplied JSON plans.
- Workout day and focus selection, exercise completion, a completion calendar, and a 7-day activity chart.
- A local 30-day challenge with daily check-ins, a streak, a 30-day calendar, milestone messages, and privacy-safe text sharing.
- Meal logging with explicitly approximate calorie and macro values.
- Daily targets, local-date logging, weight history, and on-device persistence.

The current app does **not** call an AI service, recognize food from images, or run live pose analysis. Those require separate technical work, privacy decisions, and cost controls. Until then, describe plan generation as profile-based or rules-based rather than AI-generated.

## Suggested implementation shape

- **Client:** React Native with Expo; keep the current local-first flow so the app works without an account.
- **Local data:** Versioned profile, workout, food, challenge, and progress records. Use the device's local date for day grouping and an absolute timestamp for event times.
- **Optional backend later:** Add authentication and sync only when users need multiple devices or social features.
- **AI integration later:** Call AI providers through a small server endpoint. Never embed provider secrets in the mobile app. Validate outputs before presenting or saving them.
- **Camera later:** Ask for camera/photo access only when the user starts scanning or choosing a progress photo.

## Health, privacy, and trust

- Treat calorie targets as estimates and avoid aggressive weight-loss recommendations.
- Do not present AI output as medical advice or diagnose injuries or health conditions.
- Show the user what was estimated and let them correct the result.
- Keep photos private by default; ask separately before sharing any image or personal measurement.
- Provide controls to edit and delete local records. If cloud sync is added, document retention and deletion behavior before launch.

## Launch measures

Measure whether the app helps people return and complete a useful action before optimizing for downloads:

- Onboarding completion rate.
- First workout started and completed.
- First meal logged.
- Weekly active users and workouts completed per active user.
- Day 7 and day 30 retention.
- Challenge completion and voluntary share rate.
- Correction rate for estimated meal calories, as a signal of estimate quality.

Do not treat viral reach as guaranteed. Improve the coaching loop and user outcomes first; sharing should be an optional result of progress, not a condition for using the app.
