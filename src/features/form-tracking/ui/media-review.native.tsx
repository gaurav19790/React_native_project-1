import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';
import {
  detectOnImage, detectOnVideo, landmark, worldLandmark, type PoseFrame, type VideoTask,
} from 'react-native-pose-detection';
import type { FormSample, SupportedMovement } from '../form-analysis';
import { measureClip, measurePhoto, reviewJoints, REVIEW_FPS, VIDEO_LIMIT_MS } from '../media-review';
import { useTheme } from '../../../shared/ui/theme';
import type { Measurement } from '../form-history';

type Side = 'left' | 'right';

function toSample(frame: PoseFrame, exercise: SupportedMovement, side: Side): FormSample {
  return {
    timestamp: frame.timestamp,
    joints: reviewJoints[exercise].map((name) => landmark(frame, `${side}${name}`)),
    angle: frame.angles?.[`${side}${exercise === 'Squat' ? 'Knee' : 'Elbow'}`],
    shoulder: worldLandmark(frame, `${side}Shoulder`) ?? undefined,
    hip: worldLandmark(frame, `${side}Hip`) ?? undefined,
    ankle: worldLandmark(frame, `${side}Ankle`) ?? undefined,
  };
}

// Only the temporary copy returned by Expo's system picker can be removed.
function clearPickerCopy(uri: string) {
  try {
    const prefix = Paths.cache.uri.replace(/\/$/, '') + '/ImagePicker/';
    if (uri.startsWith(prefix) && /^[\w-]+\.[a-z0-9]+$/i.test(uri.slice(prefix.length))) {
      new File(uri).delete();
    }
  } catch { /* Temporary cache also expires under OS management. */ }
}

export default function MediaReview({ exercise, onSave, saving }: {
  exercise: SupportedMovement;
  onSave: (measurement: Measurement) => Promise<void>;
  saving: boolean;
}) {
  const { ui } = useTheme();
  const [result, setResult] = useState<Measurement>();
  const [side, setSide] = useState<Side>('left');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef<{ task?: VideoTask } | null>(null);
  const cancel = () => {
    const task = active.current?.task;
    active.current = null;
    task?.cancel();
  };
  // The parent keys the panel by exercise. A fresh mount starts with empty results.
  useEffect(() => () => {
    const request = active.current;
    active.current = null;
    request?.task?.cancel();
  }, []);

  const review = async (video: boolean) => {
    if (active.current) return;
    const request: { task?: VideoTask } = {};
    active.current = request;
    const current = () => active.current === request;
    setBusy(true);
    setResult(undefined);
    setMessage('Choose a file from your library.');
    let uri = '';
    try {
      const picked = await launchImageLibraryAsync({ mediaTypes: [video ? 'videos' : 'images'] });
      if (picked.canceled) {
        if (current()) setMessage('');
        return;
      }
      const asset = picked.assets[0];
      uri = asset?.uri ?? '';
      if (!current()) return;
      if (!asset || !/^(file|content):\/\//.test(uri)) {
        setMessage('Choose a file stored on this device.');
        return;
      }
      const options = { angles: true, minConfidence: 0.7, worldLandmarks: true };
      if (!video) {
        setMessage('Checking visible joints…');
        const frames = await detectOnImage(uri, { ...options, maxPoses: 2 });
        if (!current()) return;
        if (frames.length !== 1) {
          setMessage('Use a clear photo of one person with the full body in view.');
          return;
        }
        const { visible, angle } = measurePhoto(exercise, toSample(frames[0], exercise, side));
        const label = exercise === 'Squat' ? 'knee' : 'elbow';
        if (angle !== null) setResult({ kind: 'photo', side, angle });
        setMessage(`Visible on the ${side} side · ${visible.join(', ') || 'none'}. ` +
          (angle === null ? 'Use a clearer side view to measure the angle.'
            : `Estimated ${label} angle · ${angle}°. A photo shows one position only.`));
        return;
      }
      const duration = asset.duration;
      if (!duration || !Number.isFinite(duration) || duration < 1000 || duration > VIDEO_LIMIT_MS) {
        setMessage('Select a video with a readable duration of 1–30 seconds.');
        return;
      }
      setMessage('Reviewing the clip on this device…');
      request.task = detectOnVideo(uri, {
        ...options, fps: REVIEW_FPS, endMs: Math.ceil(duration),
        onProgress: (fraction) => {
          if (current()) setMessage(`Reviewing clip · ${Math.round(fraction * 100)}%`);
        },
      });
      const frames = await request.task.frames;
      if (!current()) return;
      const result = measureClip(exercise, frames.map(f => toSample(f, exercise, side)), duration);
      if (result.reps !== null && result.expected <= 240) setResult({
        kind: 'video', side, reps: result.reps, seconds: Math.ceil(duration / 1000),
        clear: result.clear, expected: result.expected,
      });
      const coverage = `${result.clear} of about ${result.expected} samples clear.`;
      setMessage(result.reps === null ? `${coverage} Tracking was too brief. Try a clearer side view.`
        : `${exercise} · ${side} side · ${result.reps} estimated reps. ${coverage} Missed positions can change the count.`);
    } catch {
      if (current()) setMessage('Could not review this file. Try a local JPEG photo or short MP4 video.');
    } finally {
      if (uri) clearPickerCopy(uri);
      if (current()) {
        active.current = null;
        setBusy(false);
      }
    }
  };

  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>ON-DEVICE REVIEW · BETA</Text>
      <Text style={ui.body}>
        Choose the side facing the camera. Use a side view of one person. Files stay on your device.
        Save measurements to compare later. Only the numbers sync to your account.
      </Text>
      <View style={ui.row}>
        {(['left', 'right'] as const).map(value => (
          <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: side === value }}
            disabled={busy || saving} style={[ui.chip, side === value && ui.chipActive]}
            onPress={() => { setMessage(''); setResult(undefined); setSide(value); }}>
            <Text style={[ui.chipText, side === value && ui.chipTextActive]}>
              {value === 'left' ? 'Left side' : 'Right side'}
            </Text>
          </Pressable>
        ))}
      </View>
      {busy ? (
        <Pressable accessibilityRole="button" style={ui.secondary}
          onPress={() => { cancel(); setBusy(false); setMessage('Review cancelled.'); }}>
          <Text style={ui.secondaryText}>Cancel review</Text>
        </Pressable>
      ) : (
        <>
          <Pressable accessibilityRole="button" disabled={saving} style={ui.secondary} onPress={() => void review(false)}>
            <Text style={ui.secondaryText}>Measure a photo</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={saving} style={ui.secondary} onPress={() => void review(true)}>
            <Text style={ui.secondaryText}>Count video reps · 1–30 sec</Text>
          </Pressable>
        </>
      )}
      {!!message && <Text accessibilityLiveRegion="polite" style={ui.body}>{message}</Text>}
      {result && <Pressable accessibilityRole="button" disabled={saving} style={ui.button}
        onPress={() => void onSave(result)}>
        <Text style={ui.buttonText}>{saving ? 'Saving…' : 'Save measurement'}</Text>
      </Pressable>}
    </View>
  );
}
