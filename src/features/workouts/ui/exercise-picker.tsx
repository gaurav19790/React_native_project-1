import { Image } from 'expo-image';
import { EXERCISE_MAP, exerciseImage } from '../exercises';
import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../shared/ui/theme';

export default function ExercisePicker<T extends string>({
  value,
  options,
  onChange,
  disabled = false,
  onOpen,
}: {
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  disabled?: boolean;
  onOpen?: () => void;
}) {
  const { ui, colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
    setQuery('');
  };
  const normalize = (text: string) => text.toLowerCase().replace(/[\s_-]/g, '');
  const matches = options.filter((option) => normalize(option).includes(normalize(query.trim())));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose exercise"
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => {
          onOpen?.();
          setOpen(true);
        }}
        style={[
          ui.input,
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <View>
          <Text style={[ui.caption, { fontSize: 10 }]}>CAMERA EXERCISE</Text>
          <Text style={[ui.body, { color: colors.ink, fontWeight: '800', fontSize: 16 }]}>
            {value}
          </Text>
        </View>
        <Feather name="chevron-down" size={20} color={colors.green} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#14201899' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView
            style={{
              backgroundColor: colors.paper,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              maxHeight: '80%',
            }}
            edges={['bottom']}
          >
            <View style={{ padding: 22, gap: 14, flexShrink: 1 }}>
              <View style={ui.row}>
                <Text style={[ui.title, { flex: 1 }]}>Choose exercise</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close exercise picker"
                  onPress={close}
                >
                  <Feather name="x" size={24} color={colors.ink} />
                </Pressable>
              </View>
              <TextInput
                accessibilityLabel="Search camera exercises"
                value={query}
                onChangeText={setQuery}
                placeholder="Search movements"
                placeholderTextColor={colors.muted}
                autoCorrect={false}
                style={ui.input}
              />
              <ScrollView
                contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 320, flexShrink: 1 }}
              >
                {matches.map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityLabel={option}
                    accessibilityState={{ selected: option === value }}
                    onPress={() => {
                      onChange(option);
                      close();
                    }}
                    style={{
                      width: '48%',
                      flexGrow: 1,
                      padding: 10,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: option === value ? colors.green : colors.line,
                      backgroundColor: colors.surface,
                      gap: 8,
                    }}
                  >
                    {(() => {
                      const id = (
                        {
                          Squat: 'Bodyweight_Squat',
                          'Push-up': 'Pushups',
                          'Biceps curl': 'Dumbbell_Bicep_Curl',
                        } as Record<string, string>
                      )[option];
                      const ref = EXERCISE_MAP.get(id)?.images[0];
                      return ref ? (
                        <Image
                          source={{ uri: exerciseImage(ref) }}
                          accessibilityLabel={`${option} exercise reference`}
                          contentFit="contain"
                          style={{ width: '100%', height: 110, borderRadius: 10 }}
                        />
                      ) : null;
                    })()}
                    <Text style={[ui.body, { fontSize: 16, fontWeight: '700' }]}>{option}</Text>
                    <Text style={ui.caption}>
                      {option === 'Biceps curl'
                        ? 'Experimental · one arm'
                        : 'Supported live movement'}
                    </Text>
                    {option === value && <Feather name="check" size={20} color={colors.green} />}
                  </Pressable>
                ))}
                {!matches.length && (
                  <Text style={ui.body}>No supported movement matches your search.</Text>
                )}
              </ScrollView>
              <Text style={ui.caption}>
                Camera tracking supports this list. Use the workout library to log other exercises
                manually.
              </Text>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
