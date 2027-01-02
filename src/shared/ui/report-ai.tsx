import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { callService } from '../../services/supabase';
import { useSession } from '../../features/account/session-provider';
import { useTheme } from './theme';

type Source = 'goal' | 'coach' | 'workout' | 'meal' | 'form';
export default function ReportAI({ source, content }: { source: Source; content: string }) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState('unsafe');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  if (!session) return null;
  return <View style={{ gap: 10 }}>
    <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)}>
      <Text style={ui.link}>Report this AI response</Text>
    </Pressable>
    {expanded && <>
      <Text style={ui.caption}>Send this response and your notes to GymCoach for review, linked to your account. Photos and your fitness profile are not attached. Avoid personal information in your notes.</Text>
      <Text style={ui.caption}>{content.slice(0, 8000)}</Text>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        {(['unsafe', 'inaccurate', 'offensive', 'other'] as const).map((value) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: reason === value }} onPress={() => setReason(value)} style={ui.secondary}>
          <Text style={ui.secondaryText}>{reason === value ? '● ' : '○ '}{value}</Text>
        </Pressable>)}
      </View>
      <TextInput accessibilityLabel="Report notes (optional)" style={ui.input} placeholderTextColor={colors.muted} placeholder="Optional details" multiline maxLength={1000} value={notes} onChangeText={setNotes} />
      <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={async () => {
        setBusy(true); setMessage('');
        try {
          await callService('report-ai', { source, reason, content: content.slice(0, 8000), notes });
          setMessage('Report received. Thank you for helping us review AI responses.');
          setExpanded(false); setNotes('');
        } catch (error) { setMessage(error instanceof Error ? error.message : 'Report could not be sent. Try again.'); }
        finally { setBusy(false); }
      }}><Text style={ui.secondaryText}>{busy ? 'Sending…' : 'Send report'}</Text></Pressable>
    </>}
    {message ? <Text accessibilityRole="alert" style={ui.caption}>{message}</Text> : null}
  </View>;
}
