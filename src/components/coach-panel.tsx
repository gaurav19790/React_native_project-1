import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AppState, UserProfile } from '../data/default-profile';
import { coachingContext, profileKey } from '../lib/profile';
import { callService } from '../lib/supabase';
import { useSession } from './session-provider';
import { useTheme } from './ui';
import { trainingGuide } from '../lib/fitness-goals';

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
      <Text style={ui.eyebrow}>COACH TIP</Text>
      <Text style={ui.body}>{current ? summary.text : trainingGuide(profile).preparation}</Text>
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
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {error}
        </Text>
      ) : null}
      {current && <Text style={ui.caption}>AI-generated guidance</Text>}
    </View>
  );
}
