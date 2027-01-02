# Dark mode follow-up

The owner reported white input text on a white background when the phone uses dark mode. The source currently requests a light interface in app.json. The precise device rendering cause remains unverified. The current release does not provide a complete dark theme.

The next theme cycle should use a shared palette for screen backgrounds, cards, input surfaces, text, placeholders, borders, selected controls, disabled controls, errors and focus indicators. Follow the device theme by default and offer a saved Light, Dark or System choice in Profile. Keep the preference separate from account fitness data.

Apply both palettes to authentication, onboarding, Today, Workout, the diary and set log, Food, Progress, Form Studio, profile, account controls and membership. Include calendars, camera setup, modal sheets and keyboard appearance. Native and web platform controls need explicit checks.

Verify typed input, placeholder, selection, cursor, autofill, secure password entry and validation messages against the actual surface color. Use WCAG contrast thresholds of at least 4.5:1 for normal text and 3:1 for large text. Check native Android with the system dark setting, theme changes while the app is open, keyboard open and closed, and app restarts. Browser color-scheme emulation supplements the phone check.

Do not mark the defect resolved until an Android check confirms the affected field is readable. Production version 1.0.8 code 11 was built before a full dark theme was implemented.
