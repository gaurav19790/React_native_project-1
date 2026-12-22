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
import { ui } from './ui';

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
          <Text style={[ui.body, { color: '#19251c', fontWeight: '800', fontSize: 16 }]}>
            {value}
          </Text>
        </View>
        <Feather name="chevron-down" size={20} color="#345620" />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#14201899' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView
            style={{
              backgroundColor: '#f5f6f2',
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
                  <Feather name="x" size={24} color="#19251c" />
                </Pressable>
              </View>
              <TextInput
                accessibilityLabel="Search camera exercises"
                value={query}
                onChangeText={setQuery}
                placeholder="Search movements"
                placeholderTextColor="#717a70"
                autoCorrect={false}
                style={ui.input}
              />
              <ScrollView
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
                      paddingVertical: 18,
                      paddingHorizontal: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: '#dce2d5',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text style={[ui.body, { fontSize: 16, fontWeight: '700' }]}>{option}</Text>
                    {option === value && <Feather name="check" size={20} color="#345620" />}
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
