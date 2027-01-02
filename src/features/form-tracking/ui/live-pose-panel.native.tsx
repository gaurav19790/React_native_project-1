import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, View, useWindowDimensions } from 'react-native';
import {
  landmark,
  PoseCamera,
  useCameraPermission,
  worldLandmark,
  type JointName,
} from 'react-native-pose-detection';
import { LivePoseProps } from '../live-pose-types';
import { useTheme } from '../../../shared/ui/theme';
import { poseErrorResponse } from '../pose-errors';
import { isStagingApp } from '../../../config/foundation-mode';

export default function LivePosePanel({
  exercise,
  side,
  active,
  counter,
  compact = false,
  automatic = false,
  onActiveChange,
  onSample,
  onUnavailable,
  onTrackingLost,
}: LivePoseProps) {
  const { ui, colors } = useTheme();
  const { height } = useWindowDimensions();
  const previewHeight = compact ? Math.max(240, Math.min(340, height * 0.4)) : 390;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const permission = useCameraPermission({ ask: false });
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [error, setError] = useState('');
  const [requesting, setRequesting] = useState(false);
  const start = async () => {
    if (requesting) return;
    setRequesting(true);
    setError('');
    try {
      const result = permission.granted ? { granted: true } : await permission.request();
      if (!mounted.current) return;
      if (result.granted) onActiveChange(true);
      else setError('Camera permission was not granted. You can use the guide without a camera.');
    } catch {
      if (!mounted.current) return;
      setError('Live tracking needs a native development build with the pose-detection module.');
    } finally {
      if (mounted.current) setRequesting(false);
    }
  };
  const joint = (name: string) => `${side}${name}` as JointName;
  return (
    <View style={[ui.card, compact && { padding: 14, gap: 6, marginBottom: 0 }]}>
      <Text style={compact ? [ui.label, { marginTop: 0 }] : ui.title}>
        {compact ? 'LIVE CAMERA' : 'On-device movement cues'}
      </Text>
      {active && permission.granted ? (
        <View style={{ height: previewHeight }}>
          <PoseCamera
            style={{ height: previewHeight, borderRadius: 20, overflow: 'hidden' }}
            facing={facing}
            profile="balanced"
            logLevel={isStagingApp ? 'error' : 'off'}
            analysisResolution="480p"
            maxPoses={1}
            minConfidence={0.7}
            data={{
              mode: 'throttled',
              throttleMs: 150,
              landmarks: true,
              worldLandmarks: !automatic,
              angles: true,
            }}
            overlay={{
              color: colors.lime,
              lineWidth: 3,
              pointRadius: 3,
              angles: automatic
                ? []
                : [
                    {
                      joint: `${side}${exercise === 'Squat' ? 'Knee' : 'Elbow'}`,
                      minVisibility: 0.7,
                    },
                  ],
            }}
            onPose={(frame) => {
              try {
                const names =
                  exercise === 'Squat'
                    ? ['Shoulder', 'Hip', 'Knee', 'Ankle']
                    : exercise === 'Biceps curl'
                      ? ['Shoulder', 'Elbow', 'Wrist', 'Hip']
                      : ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Ankle'];
                const world = (name: string) => {
                  const p = worldLandmark(frame, joint(name));
                  const visible = landmark(frame, joint(name));
                  return p && p.visibility >= 0.7 && visible.visibility >= 0.7 ? p : undefined;
                };
                const readSide = (which: 'left' | 'right') => ({
                  recognition: {
                    shoulder: landmark(frame, `${which}Shoulder`),
                    hip: landmark(frame, `${which}Hip`),
                    knee: landmark(frame, `${which}Knee`),
                    ankle: landmark(frame, `${which}Ankle`),
                    elbow: landmark(frame, `${which}Elbow`),
                    wrist: landmark(frame, `${which}Wrist`),
                  },
                  motionAngles: {
                    shoulder: frame.angles?.[`${which}Shoulder`],
                    knee: frame.angles?.[`${which}Knee`],
                    hip: frame.angles?.[`${which}Hip`],
                    elbow: frame.angles?.[`${which}Elbow`],
                  },
                });
                if (automatic) {
                  onSample({
                    ...readSide('left'),
                    otherSide: readSide('right'),
                    timestamp: frame.timestamp,
                    joints: [],
                  });
                  return;
                }
                onSample({
                  ...readSide(side),
                  timestamp: frame.timestamp,
                  angle: frame.angles?.[`${side}${exercise === 'Squat' ? 'Knee' : 'Elbow'}`],
                  joints: names.map((name) => landmark(frame, joint(name))),
                  shoulder: world('Shoulder'),
                  hip: world('Hip'),
                  ankle: world('Ankle'),
                });
              } catch {
                onUnavailable(
                  'The pose frame could not be interpreted. Reposition or restart the camera.',
                );
              }
            }}
            onError={(event) => {
              if (!mounted.current) return;
              if (isStagingApp) {
                // Local device diagnostics only; never log frames or landmarks.
                console.warn(
                  '[GymCoachPose]',
                  event.code,
                  event.fatal ? 'fatal' : 'recovered',
                  event.message.slice(0, 400),
                );
              }
              const response = poseErrorResponse(event);
              setError(response.message);
              if (response.stop) {
                onActiveChange(false);
                onUnavailable(response.message);
              } else {
                // The SDK recovered. Keep its camera/CPU pipeline alive, but
                // invalidate the partial cycle and clear stale positive cues.
                onTrackingLost?.(response.message);
              }
            }}
          />
          {counter !== undefined && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: 14,
                right: 14,
                borderRadius: 16,
                backgroundColor: '#19251cee',
                paddingHorizontal: 20,
                paddingVertical: 10,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: colors.lime,
                  fontSize: 48,
                  fontWeight: '900',
                  fontVariant: ['tabular-nums'],
                }}
                accessibilityLabel={`${counter} live tracked reps`}
              >
                {counter}
              </Text>
              <Text style={{ color: colors.onHero, fontSize: 12 }}>ESTIMATED REPS</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={{ backgroundColor: colors.hero, borderRadius: 18, padding: 25, gap: 12 }}>
          <Text style={[ui.body, { color: colors.heroMuted }]}>
            {permission.error
              ? 'A native development build is required for live pose tracking. Reference positions remain available without live tracking.'
              : compact
                ? 'Side view · one person · full body in frame.'
                : 'Place the phone on a stable support, show one person side-on, and include the whole body in the frame.'}
          </Text>
          {!permission.error && (
            <Pressable
              accessibilityRole="button"
              disabled={requesting || (!permission.granted && !permission.canAskAgain)}
              onPress={start}
              style={ui.button}
            >
              <Text style={ui.buttonText}>
                {requesting ? 'Requesting camera…' : 'Start live camera'}
              </Text>
            </Pressable>
          )}
          {permission.status === 'blocked' && (
            <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()}>
              <Text style={[ui.link, { color: colors.lime }]}>Open camera settings</Text>
            </Pressable>
          )}
        </View>
      )}
      <View style={ui.row}>
        {active && (
          <Pressable
            accessibilityRole="button"
            style={ui.secondary}
            onPress={() => onActiveChange(false)}
          >
            <Text style={ui.secondaryText}>Pause camera</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          style={ui.secondary}
          onPress={() => {
            onActiveChange(false);
            setFacing(facing === 'front' ? 'back' : 'front');
          }}
        >
          <Text style={ui.secondaryText}>Camera: {facing} · switch</Text>
        </Pressable>
      </View>
      {error ? <Text style={ui.message}>{error}</Text> : null}
      <Text style={ui.caption}>
        {compact
          ? 'On-device tracking. Estimates only; stop if uncomfortable.'
          : 'Frames stay on your device. Keep your head in position and review cues between sets. Camera cues are experimental and cannot guarantee correct form or prevent injury.'}
      </Text>
    </View>
  );
}
