import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  AppState as NativeAppState,
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useSession } from './session-provider';
import LivePosePanel from './live-pose-panel';
import PhotoInput from './photo-input';
import { ui } from './ui';
import { EXERCISE_MAP, exerciseImage } from '../lib/exercises';
import { FormFeedback, FormSample, FormSession, SupportedMovement } from '../lib/form-analysis';
import { ReviewPhoto } from '../lib/photo';
import { callService } from '../lib/supabase';

type PhotoFeedback = {
  usable: boolean;
  summary: string;
  positives: string[];
  observations: { observation: string; adjustment: string; why: string }[];
  limitations: string[];
};
const initialFeedback = (reps = 0): FormFeedback => ({
  status: 'untracked',
  phase: 'Set up',
  reps,
  title: 'No live assessment yet',
  observation: 'Read the setup guide, then start the supported on-device camera when ready.',
  adjustment:
    'Use an unloaded, comfortable version first. Stop the set if you feel pain or become unwell.',
  positives: [],
});
const guides = {
  Squat: {
    id: 'Bodyweight_Squat',
    steps: [
      'Stand with a comfortable stance and keep your whole foot supported.',
      'Brace gently, then bend your hips and knees together in a controlled descent.',
      'Choose a comfortable depth without forcing range. Return with control.',
    ],
    mistakes: [
      [
        'Rushing or losing control',
        'Reduce the pace or load. Practise a smaller, comfortable movement first.',
      ],
      [
        'Feet shifting or heels lifting',
        'Pause and reset your stance; reduce the range if needed. The side camera cannot verify foot pressure.',
      ],
      [
        'Trying to force a target depth',
        'Use a comfortable range. A smaller range is not automatically incorrect.',
      ],
    ],
    beginner:
      'Practise a controlled sit-to-stand from a stable chair without relying on the camera to assess the chair.',
    intermediate:
      'Only add load after you can repeat the movement with control. This checker does not assess bar path or loading.',
    limits:
      'Not assessed: front-view knee tracking, foot pressure, spinal detail, load suitability, or pain.',
    url: 'https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/',
  },
  'Push-up': {
    id: 'Pushups',
    steps: [
      'Place your hands comfortably and set up with your trunk supported in a line.',
      'Lower your chest and hips together at a controlled pace without letting the midsection drift.',
      'Press back up with control. Reduce the difficulty before fatigue changes your movement.',
    ],
    mistakes: [
      [
        'Hips drifting away from the body line',
        'Brace gently and move the torso and hips together. Stop and try an easier wall or stable incline variation if needed.',
      ],
      [
        'Craning the neck to watch the phone',
        'Keep the head aligned with the trunk. Check the screen between sets.',
      ],
      [
        'Grinding through a painful or uncontrolled rep',
        'Stop the set. Use a more manageable variation, and seek qualified help for pain.',
      ],
    ],
    beginner:
      'Learn with a wall or stable incline push-up first. The live counter is tuned for a standard push-up and may miss modified ranges.',
    intermediate:
      'Prioritise a controlled, repeatable movement over adding reps or load. Review any persistent discomfort with a qualified professional.',
    limits:
      'Not assessed: wrist/shoulder loading, pain, all three-dimensional rotation, or the suitability of an incline surface.',
    url: 'https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/',
  },
};

export default function FormCoachScreen() {
  const { session } = useSession();
  const [exercise, setExercise] = useState<SupportedMovement>('Squat');
  const [experience, setExperience] = useState<'beginner' | 'intermediate'>('beginner');
  const [side, setSide] = useState<'left' | 'right'>('left');
  const [active, setActive] = useState(false);
  const [feedback, setFeedback] = useState<FormFeedback>(initialFeedback());
  const engine = useRef(new FormSession('Squat'));
  const lastFrameAt = useRef(0);
  const liveRef = useRef(false);
  const [photo, setPhoto] = useState<ReviewPhoto | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<PhotoFeedback | null>(null);
  const [message, setMessage] = useState('');
  const guide = guides[exercise];
  const reference = EXERCISE_MAP.get(guide.id)!;
  const stop = (text?: string) => {
    liveRef.current = false;
    setActive(false);
    engine.current.resetTracking();
    setFeedback({
      ...initialFeedback(engine.current.reps),
      title: text ?? 'Camera paused',
      observation: 'No current movement assessment is shown while the camera is paused.',
    });
  };
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (Date.now() - lastFrameAt.current > 1800) {
        engine.current.resetTracking();
        setFeedback({
          ...initialFeedback(engine.current.reps),
          title: 'Waiting for clear tracking',
          observation: 'No fresh pose has arrived. Previous positives have been cleared.',
          adjustment: 'Keep the full body visible. Reposition or restart the camera if needed.',
        });
      }
    }, 1000);
    const subscription = NativeAppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        liveRef.current = false;
        setActive(false);
        engine.current.resetTracking();
        setFeedback(initialFeedback(engine.current.reps));
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [active]);
  const sample = (frame: FormSample) => {
    if (!liveRef.current) return;
    lastFrameAt.current = Date.now();
    const next = engine.current.update(frame);
    setFeedback((previous) =>
      previous.status === next.status &&
      previous.title === next.title &&
      previous.observation === next.observation &&
      previous.adjustment === next.adjustment &&
      previous.phase === next.phase &&
      previous.reps === next.reps &&
      previous.positives.join('|') === next.positives.join('|')
        ? previous
        : next,
    );
  };
  const changeExercise = (next: SupportedMovement) => {
    stop();
    setExercise(next);
    engine.current = new FormSession(next);
    setFeedback(initialFeedback());
    setPhotoFeedback(null);
    setMessage('');
  };
  const reviewPhoto = async () => {
    if (!AI_ENABLED) { setMessage(AI_DISABLED_MESSAGE); return; }
    if (!session) {
      setMessage(
        'Sign in to request an AI photo review. The technique guide and on-device cues do not require AI.',
      );
      return;
    }
    if (!photo || !consent) {
      setMessage(
        'Choose a clear full-body photo and confirm photo consent before requesting a review.',
      );
      return;
    }
    if (busy) return;
    setBusy(true);
    setMessage('');
    setPhotoFeedback(null);
    try {
      setPhotoFeedback(
        await callService<PhotoFeedback>('vision-assistant', {
          action: 'form',
          consent: true,
          exercise,
          experience,
          photo: photo.dataUrl,
        }),
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Photo review is unavailable.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={ui.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{
          padding: 24,
          paddingBottom: 50,
          width: '100%',
          maxWidth: 850,
          alignSelf: 'center',
          gap: 19,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        >
          <Text style={[ui.link, { textAlign: 'left' }]}>← Back to workout</Text>
        </Pressable>
        <Text style={ui.eyebrow}>GYMCOACH / LEARN YOUR MOVEMENT</Text>
        <Text style={ui.largeTitle}>Understand your form.</Text>
        <Text style={ui.subtitle}>
          Clear setup steps, visible movement cues, and practical adjustments for learning. A camera
          cannot confirm safe technique or rule out injury.
        </Text>
        <View style={ui.row}>
          {(['Squat', 'Push-up'] as const).map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              aria-pressed={exercise === e}
              disabled={busy}
              onPress={() => changeExercise(e)}
              style={[ui.chip, exercise === e && ui.chipActive]}
            >
              <Text style={[ui.chipText, exercise === e && ui.chipTextActive]}>{e}</Text>
            </Pressable>
          ))}
        </View>
        <View style={ui.row}>
          {(['beginner', 'intermediate'] as const).map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              aria-pressed={experience === e}
              disabled={busy}
              onPress={() => {
                setExperience(e);
                setPhotoFeedback(null);
              }}
              style={[ui.chip, experience === e && ui.chipActive]}
            >
              <Text style={[ui.chipText, experience === e && ui.chipTextActive]}>
                {e === 'beginner' ? 'Beginner' : 'Intermediate'}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={ui.card}>
          <Text style={ui.title}>Before your first rep</Text>
          {guide.steps.map((text, i) => (
            <Text key={text} style={ui.body}>
              {i + 1}. {text}
            </Text>
          ))}
          <Text style={ui.message}>{guide[experience]}</Text>
          <View style={ui.row}>
            {reference.images.slice(0, 2).map((path, i) => (
              <Image
                key={path}
                source={{ uri: exerciseImage(path) }}
                accessibilityLabel={`${exercise} reference position ${i + 1}`}
                style={{
                  flex: 1,
                  minWidth: 200,
                  height: 200,
                  borderRadius: 15,
                  backgroundColor: '#fff',
                }}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ))}
          </View>
        </View>
        <Text style={ui.label}>Which side is visible to the camera?</Text>
        <View style={ui.row}>
          {(['left', 'right'] as const).map((s) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              aria-pressed={side === s}
              style={[ui.chip, side === s && ui.chipActive]}
              onPress={() => {
                stop();
                setSide(s);
                engine.current = new FormSession(exercise);
                setFeedback(initialFeedback());
              }}
            >
              <Text style={[ui.chipText, side === s && ui.chipTextActive]}>
                {s === 'left' ? 'Left' : 'Right'} side
              </Text>
            </Pressable>
          ))}
        </View>
        <LivePosePanel
          key={`${exercise}:${side}`}
          exercise={exercise}
          side={side}
          active={active}
          onActiveChange={(value) => {
            if (value) {
              liveRef.current = true;
              engine.current.restartTracking();
              lastFrameAt.current = Date.now();
              setActive(true);
            } else stop();
          }}
          onSample={sample}
          onUnavailable={(text) => stop(text)}
        />
        <View
          style={[
            ui.card,
            { backgroundColor: feedback.status === 'adjust' ? '#fff2df' : '#edf3e2' },
          ]}
        >
          <Text style={ui.eyebrow}>
            {feedback.status.toUpperCase()} / {feedback.phase.toUpperCase()}
          </Text>
          <Text style={ui.title}>{feedback.title}</Text>
          <Text style={ui.body}>{feedback.observation}</Text>
          <Text style={[ui.body, { fontWeight: '700' }]}>{feedback.adjustment}</Text>
          {feedback.positives.map((p) => (
            <Text key={p} style={ui.body}>
              ✓ {p}
            </Text>
          ))}
          <Text style={ui.caption}>
            Tracked cycles: {feedback.reps}. A counted cycle is not a “correct-form” certificate.
            Comfortable or modified ranges may not meet the counter’s thresholds.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              stop();
              engine.current = new FormSession(exercise);
              setFeedback(initialFeedback());
            }}
          >
            <Text style={ui.link}>Reset practice session</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={ui.secondary}
            onPress={() => stop('Stop the set if you have pain')}
          >
            <Text style={[ui.secondaryText, { color: '#a33b34' }]}>
              I feel pain · stop practice
            </Text>
          </Pressable>
        </View>
        <View style={ui.card}>
          <Text style={ui.title}>Common things to review</Text>
          {guide.mistakes.map(([mistake, fix]) => (
            <View
              key={mistake}
              style={{ gap: 6, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#e1e5dc' }}
            >
              <Text style={[ui.body, { fontWeight: '800' }]}>{mistake}</Text>
              <Text style={ui.body}>{fix}</Text>
            </View>
          ))}
          <Text style={ui.caption}>{guide.limits}</Text>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(guide.url)}>
            <Text style={ui.link}>Read the ACE exercise reference</Text>
          </Pressable>
        </View>
        <View style={ui.card}>
          <Text style={ui.eyebrow}>OPTIONAL / AI PHOTO REVIEW</Text>
          <Text style={ui.title}>Review a single position</Text>
          <Text style={ui.body}>
            Choose one clear, side-on photo of yourself doing {exercise.toLowerCase()}. A still
            photo can suggest positioning details to review; it cannot evaluate a full rep or
            certify technique.
          </Text>
          {active && (
            <Text style={ui.message}>
              Pause live practice before choosing or reviewing a photo.
            </Text>
          )}
          <PhotoInput
            disabled={busy || active}
            photo={photo}
            onChange={(p) => {
              setPhoto(p);
              setConsent(false);
              setPhotoFeedback(null);
            }}
          />
          <Pressable
            accessibilityRole="checkbox"
            aria-checked={consent}
            accessibilityState={{ checked: consent }}
            disabled={busy}
            onPress={() => setConsent(!consent)}
          >
            <Text style={ui.body}>
              {consent ? '☑' : '☐'} I agree to send this photo to OpenAI for a limited positioning
              review. It will not be added to my saved fitness history.
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={ui.button}
            disabled={busy || active}
            onPress={reviewPhoto}
          >
            {busy ? (
              <ActivityIndicator color="#d9f36a" />
            ) : (
              <Text style={ui.buttonText}>Review my form photo</Text>
            )}
          </Pressable>
          <Text style={ui.caption}>
            Uses one AI request. Crop out bystanders and identifying details before sending.
          </Text>
          {photoFeedback && (
            <View style={{ gap: 12 }}>
              <Text style={ui.body}>{photoFeedback.summary}</Text>
              <ReportAI source="form" content={JSON.stringify(photoFeedback)} />
              {photoFeedback.usable && (
                <>
                  {photoFeedback.positives.map((p, i) => (
                    <Text key={i} style={ui.body}>
                      Visible positive: {p}
                    </Text>
                  ))}
                  {photoFeedback.observations.map((o, i) => (
                    <View
                      key={i}
                      style={{ gap: 5, padding: 14, backgroundColor: '#f0f3e9', borderRadius: 12 }}
                    >
                      <Text style={[ui.body, { fontWeight: '800' }]}>
                        To review: {o.observation}
                      </Text>
                      <Text style={ui.body}>Try: {o.adjustment}</Text>
                      <Text style={ui.caption}>Why: {o.why}</Text>
                    </View>
                  ))}
                </>
              )}
              {photoFeedback.limitations.map((l, i) => (
                <Text key={i} style={ui.caption}>
                  Not confirmed: {l}
                </Text>
              ))}
            </View>
          )}
        </View>
        {message ? (
          <Text accessibilityRole="alert" style={ui.message}>
            {message}
          </Text>
        ) : null}
        <Text style={ui.caption}>
          If exercise causes pain or you feel unwell, stop. Persistent symptoms, an existing injury,
          or uncertainty about a movement call for qualified coaching/clinical advice. References
          and camera cues do not replace an individual assessment.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            void Linking.openURL(
              'https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/',
            )
          }
        >
          <Text style={ui.link}>NHS general exercise guidance</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
