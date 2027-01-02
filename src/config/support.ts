export const SUPPORT_EMAIL = 'gauravlaunchroom@gmail.com';
export const supportUrl = (subject = 'GymCoach support') =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
