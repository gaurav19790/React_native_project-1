import { Platform } from 'react-native';
import { isStagingApp } from './foundation-mode';
import { localPreviewAllowed } from './preview-policy';
export const LOCAL_PREVIEW_ALLOWED = localPreviewAllowed(
  Platform.OS,
  isStagingApp,
  process.env.EXPO_PUBLIC_LOCAL_PREVIEW,
);
