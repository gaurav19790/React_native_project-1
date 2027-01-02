import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../../../config/capabilities';
import { FIREBASE_ACCOUNTS } from '../../account/account-mode';
import ReportAI from '../../../shared/ui/report-ai';
import { useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { usePoseSession } from '../use-pose-session';
import { router, useLocalSearchParams } from 'expo-router';
import { useFitnessData } from '../../../state/fitness-context';
import { DiaryUnavailableError, saveDiaryChange } from '../../../state/diary-save';
import { addFormHistory } from '../form-history';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useSession } from '../../account/session-provider';
import LivePosePanel from './live-pose-panel';
import ExercisePicker from '../../workouts/ui/exercise-picker';
import PhotoInput from '../../../shared/ui/photo-input';
import { useTheme } from '../../../shared/ui/theme';
import { EXERCISE_MAP, exerciseImage } from '../../workouts/exercises';
import { ReviewPhoto } from '../../../shared/photo';
import { callService } from '../../../services/supabase';

type GuideMovement = 'Squat' | 'Push-up';

type PhotoFeedback = {
  usable: boolean;
  summary: string;
  positives: string[];
  observations: { observation: string; adjustment: string; why: string }[];
  limitations: string[];
};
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
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const params = useLocalSearchParams<{ exercise?: string }>();
  const { save } = useFitnessData();
  const historyId = useRef(randomUUID());
  const historySaving = useRef(false);
  const [practiceSaved, setPracticeSaved] = useState(false);
  const [exercise, setExercise] = useState<GuideMovement>(params.exercise === 'Push-up' ? 'Push-up' : 'Squat');
  const [guideOpen, setGuideOpen] = useState(false);
  const [experience, setExperience] = useState<'beginner' | 'intermediate'>('beginner');
  const [side, setSide] = useState<'left' | 'right'>('left');
  const { active, feedback, stop, reset, sample, onActiveChange, invalidate, metrics, count } =
    usePoseSession(exercise);
  const [photo, setPhoto] = useState<ReviewPhoto | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<PhotoFeedback | null>(null);
  const [message, setMessage] = useState('');
  const guide = guides[exercise];
  const reference = EXERCISE_MAP.get(guide.id)!;
  const changeExercise = (next: GuideMovement) => {
    historyId.current = randomUUID();
    setPracticeSaved(false);
    stop();
    reset(next);
    setExercise(next);
    setPhotoFeedback(null);
    setMessage('');
  };
  const savePractice = async () => {
    if (historySaving.current || practiceSaved || metrics().receivedFrames === 0) return;
    historySaving.current = true;
    stop('Practice finished');
    const id = historyId.current;
    try {
      await saveDiaryChange(save, current => ({ ...current, formHistory: addFormHistory(current.formHistory, {
        id, exerciseId: guide.id, createdAt: new Date().toISOString(), source: 'on-device',
        trackedReps: count(), reviewedReps: count(), independentlyCounted: false, ...metrics(), formScore: null,
      }) }));
      if (historyId.current !== id) return;
      setPracticeSaved(true);
      setMessage('Practice summary saved in Form Studio. No media or form score was saved.');
    } catch (error) {
      if (historyId.current === id)
        setMessage(error instanceof DiaryUnavailableError ? error.message :
          'Device save failed. Keep this screen open and retry.');
    } finally { historySaving.current = false; }
  };
  const reviewPhoto = async () => {
    if (!AI_ENABLED) {
      setMessage(AI_DISABLED_MESSAGE);
      return;
    }
    if (!session) {
      setMessage(
        'Sign in to request an AI photo review. The technique guide and on-device cues use on-device pose AI without a cloud request.',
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
        <Text style={[ui.title, { fontSize: 28 }]}>Understand your form.</Text>
        <Pressable accessibilityRole="button" onPress={() => { stop(); router.push('./form-studio'); }} style={ui.secondary}><Text style={ui.secondaryText}>25 exercise entries · practice history</Text></Pressable>
        <Text style={ui.caption}>
          Side view · full body visible. Camera cues cannot certify technique.
        </Text>
        <ExercisePicker
          value={exercise}
          options={['Squat', 'Push-up'] as const}
          onChange={changeExercise}
          disabled={busy}
          onOpen={() => stop()}
        />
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
                reset();
                historyId.current = randomUUID(); setPracticeSaved(false);
                setSide(s);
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
          compact
          exercise={exercise}
          side={side}
          active={active}
          onActiveChange={(value) => {
            if (value && historySaving.current) return;
            if (value && practiceSaved) {
              reset();
              historyId.current = randomUUID();
              setPracticeSaved(false);
              setMessage('');
            }
            onActiveChange(value);
          }}
          onSample={sample}
          onTrackingLost={invalidate}
          onUnavailable={(text) => stop(text)}
        />
        <View
          style={[
            ui.card,
            { backgroundColor: feedback.status === 'adjust' ? colors.warningBg : colors.softGreen },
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
              reset();
              historyId.current = randomUUID(); setPracticeSaved(false);
            }}
          >
            <Text style={ui.link}>Reset practice session</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={ui.secondary}
            onPress={() => stop('Stop the set if you have pain')}
          >
            <Text style={[ui.secondaryText, { color: colors.red }]}>
              I feel pain · stop practice
            </Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Save practice summary" disabled={practiceSaved || metrics().receivedFrames === 0} onPress={() => void savePractice()} style={[ui.secondary, (practiceSaved || metrics().receivedFrames === 0) && { opacity: 0.5 }]}><Text style={ui.secondaryText}>{practiceSaved ? 'Practice saved' : 'Save practice summary'}</Text></Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Technique guide & photos"
          accessibilityState={{ expanded: guideOpen }}
          onPress={() => setGuideOpen((value) => !value)}
          style={ui.secondary}
        >
          <Text style={ui.secondaryText}>
            {guideOpen ? 'Hide technique guide' : 'Technique guide & photos'}
          </Text>
        </Pressable>
        {guideOpen && (
          <>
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
                      backgroundColor: colors.surface,
                    }}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                ))}
              </View>
            </View>
            <View style={ui.card}>
              <Text style={ui.title}>Common things to review</Text>
              {guide.mistakes.map(([mistake, fix]) => (
                <View
                  key={mistake}
                  style={{
                    gap: 6,
                    paddingVertical: 10,
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                  }}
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
          </>
        )}
        {AI_ENABLED && !FIREBASE_ACCOUNTS && (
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
                <ActivityIndicator color={colors.lime} />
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
                        style={{
                          gap: 5,
                          padding: 14,
                          backgroundColor: colors.softGreen,
                          borderRadius: 12,
                        }}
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
        )}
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
