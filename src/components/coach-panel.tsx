import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AppState, UserProfile } from '../data/default-profile';
import { coachingContext, profileKey } from '../lib/profile';
import { callService } from '../lib/supabase';
import { useSession } from './session-provider';
import { useTheme } from './ui';

export default function CoachPanel({
  profile,
  summary,
  onSummary,
}: {
  profile: UserProfile;
  summary: AppState['coachSummary'];
  onSummary: (summary: NonNullable<AppState['coachSummary']>) => void;
}) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const current = summary?.profileKey === profileKey(profile);
  const explain = async () => {
    if (!AI_ENABLED) { setError(AI_DISABLED_MESSAGE); return; }
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await callService<{ explanation: string }>('ai-coach', {
        action: 'explain',
        profile: coachingContext(profile),
        consent: profile.aiConsent,
      });
      onSummary({
        text: result.explanation,
        profileKey: profileKey(profile),
        createdAt: new Date().toISOString(),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your coach is unavailable. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[ui.card, { backgroundColor: colors.softGreen }]}>
      <Text style={ui.eyebrow}>✦ YOUR COACH</Text>
      <Text style={[ui.title, { fontSize: 19 }]}>A little guidance goes a long way.</Text>
      <Text style={ui.body}>
        {current
          ? summary.text
          : `${profile.workoutDaysPerWeek} days of movement, a ${profile.workoutLocation === 'home' ? 'home' : 'gym'} routine, and a goal that’s yours. Your starter plan is ready below.`}
      </Text>
      {current && <ReportAI source="coach" content={summary.text} />}
      {profile.healthNotes ? (
        <Text style={ui.message}>
          You noted a training limitation. Have a qualified professional review your starter routine
          before exercising.
        </Text>
      ) : null}
      {AI_ENABLED && session && profile.aiConsent ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          style={ui.secondary}
          onPress={explain}
        >
          {busy ? (
            <ActivityIndicator color={colors.muted} />
          ) : (
            <Text style={ui.secondaryText}>
              {current ? 'Refresh AI guidance' : 'Explain my plan with AI'} →
            </Text>
          )}
        </Pressable>
      ) : (
        <Text style={ui.caption}>
          {!AI_ENABLED ? AI_DISABLED_MESSAGE : session
            ? 'Enable AI assistance in onboarding to request personalized explanations.'
            : 'Sign in and enable AI assistance for personalized explanations.'}
        </Text>
      )}
      {error ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {error}
        </Text>
      ) : null}
      <Text style={ui.caption}>
        {current ? 'AI-generated guidance · ' : 'Profile-based starter plan · '}Fitness guidance and
        nutrition estimates need your review.
      </Text>
    </View>
  );
}
