import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { pickReviewPhoto, ReviewPhoto } from '../lib/photo';
import { useTheme } from './ui';

export default function PhotoInput({
  photo,
  onChange,
  disabled = false,
}: {
  photo: ReviewPhoto | null;
  onChange: (p: ReviewPhoto | null) => void;
  disabled?: boolean;
}) {
  const { ui, colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (camera: boolean) => {
    if (busy || disabled) return;
    setBusy(true);
    setError('');
    try {
      const p = await pickReviewPhoto(camera);
      if (p) onChange(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the photo.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 10 }}>
      {photo && (
        <Image
          source={{ uri: photo.uri }}
          accessibilityLabel="Photo selected for review"
          style={{ height: 210, width: '100%', borderRadius: 16 }}
          contentFit="contain"
        />
      )}
      <View style={ui.row}>
        <Pressable
          accessibilityRole="button"
          style={[ui.secondary, { flex: 1 }]}
          disabled={busy || disabled}
          onPress={() => void pick(false)}
        >
          <Text style={ui.secondaryText}>Upload photo</Text>
        </Pressable>
        {Platform.OS !== 'web' && (
          <Pressable
            accessibilityRole="button"
            style={[ui.secondary, { flex: 1 }]}
            disabled={busy || disabled}
            onPress={() => void pick(true)}
          >
            <Text style={ui.secondaryText}>Take photo</Text>
          </Pressable>
        )}
        {photo && (
          <Pressable
            accessibilityRole="button"
            disabled={busy || disabled}
            onPress={() => onChange(null)}
          >
            <Text style={ui.link}>Remove photo</Text>
          </Pressable>
        )}
      </View>
      {busy && <ActivityIndicator color={colors.muted} />}
      {error ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
