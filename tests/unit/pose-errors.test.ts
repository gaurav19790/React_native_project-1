import assert from 'node:assert/strict';
import test from 'node:test';
import { poseErrorResponse } from '../../src/features/form-tracking/pose-errors';
test('GPU fallback keeps the recovered on-device pipeline running', () => {
  const result = poseErrorResponse({ code: 'GPU_UNAVAILABLE', fatal: false });
  assert.equal(result.stop, false);
  assert.match(result.message, /compatible on-device tracking/);
});
test('recoverable frame errors invalidate tracking without shutting down the camera', () => {
  assert.equal(poseErrorResponse({ code: 'DETECTION_FAILED', fatal: false }).stop, false);
  assert.equal(poseErrorResponse({ code: 'CAMERA_SWITCH_FAILED', fatal: false }).stop, false);
});
test('fatal and malformed errors stop; raw native messages never enter user-facing copy', () => {
  for (const code of [
    'PERMISSION_DENIED',
    'MODEL_NOT_FOUND',
    'DETECTOR_INIT_FAILED',
    'CAMERA_START_FAILED',
    'unknown',
  ]) {
    assert.equal(poseErrorResponse({ code, fatal: true }).stop, true);
    assert.equal(poseErrorResponse({ code }).stop, true);
  }
  const native = { code: 'unknown', fatal: true, message: 'internal /private/model-path' };
  assert.doesNotMatch(poseErrorResponse(native).message, /internal|private|model-path/);
  assert.match(
    poseErrorResponse({ code: 'CAMERA_START_FAILED', fatal: true }).message,
    /could not start/,
  );
});
