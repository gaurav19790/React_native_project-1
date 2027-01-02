// The native SDK marks recovered pipelines with fatal:false. Stopping those
// events disables its CPU fallback on phones without a usable GPU delegate.
export function poseErrorResponse(event: { code: string; fatal?: boolean }) {
  if (event.fatal === false) {
    return {
      stop: false,
      message:
        event.code === 'GPU_UNAVAILABLE'
          ? 'Using compatible on-device tracking. Return to your starting position.'
          : 'Tracking restarted. Keep the required joints visible and return to your starting position.',
    };
  }
  const messages: Record<string, string> = {
    PERMISSION_DENIED: 'Camera access is unavailable. Allow camera access in settings, then retry.',
    MODEL_NOT_FOUND: 'The tracking model is missing. Install the latest GymCoach build and retry.',
    MODEL_LOAD_FAILED: 'The tracking model could not load. Close the camera and retry.',
    CAMERA_UNAVAILABLE: 'This camera is unavailable. Close other camera apps or switch cameras.',
    CAMERA_START_FAILED: 'The camera could not start. Close other camera apps and retry.',
    DETECTOR_INIT_FAILED:
      'Movement tracking could not start on this device. Close the camera and retry.',
    INVALID_CONFIG:
      'Live tracking is unavailable in this build. Use manual set review and contact support.',
  };
  return {
    stop: true,
    message:
      messages[event.code] ?? 'Live tracking stopped. Retry the camera or use manual set review.',
  };
}
