import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View, useColorScheme } from 'react-native';
import storage from '../../services/storage/device-storage';
import { getTheme, ThemeContext, useTheme, type AppearanceMode } from './theme';

const key = 'gymcoach:appearance:v1';
const choices: AppearanceMode[] = ['system', 'light', 'dark'];

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = useState<AppearanceMode>('system');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    storage.getItem(key).then(value => {
      if (active && (value === 'dark' || value === 'light')) setMode(value);
    }).catch(() => {}).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);
  const dark = (mode === 'system' ? system : mode) === 'dark';
  const changeMode = (next: AppearanceMode) => {
    setMode(next);
    void storage.setItem(key, next).catch(() => {});
  };
  return (
    <ThemeContext.Provider value={{ ...getTheme(dark), dark, mode, setMode: changeMode }}>
      {ready && children}
    </ThemeContext.Provider>
  );
}

export function AppearanceSettings() {
  const { ui, mode, setMode } = useTheme();
  return (
    <View style={ui.card}>
      <Text style={ui.title}>Appearance</Text>
      <View style={ui.row}>
        {choices.map(choice => (
          <Pressable key={choice} accessibilityRole="button" accessibilityState={{ selected: mode === choice }}
            aria-pressed={mode === choice}
            onPress={() => setMode(choice)} style={[ui.chip, mode === choice && ui.chipActive]}>
            <Text style={[ui.chipText, mode === choice && ui.chipTextActive]}>
              {choice === 'system' ? 'System' : choice === 'light' ? 'Light' : 'Dark'}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
