import { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';

const shared = {
  hero: '#19251c',
  onHero: '#ffffff',
  heroMuted: '#cbd6c5',
  lime: '#d9f36a',
  onLime: '#19251c',
};
const light = {
  ...shared,
  paper: '#f5f6f2', surface: '#ffffff', field: '#f8faf5',
  ink: '#152019', muted: '#52604e', line: '#d5ddce',
  green: '#345620', softGreen: '#edf3e3',
  action: '#19251c', onAction: '#d9f36a',
  red: '#9a352c', warning: '#85441d', warningBg: '#fff1dc',
};
const dark: typeof light = {
  ...shared,
  paper: '#101611', surface: '#1b241e', field: '#121b15',
  ink: '#f1f6ee', muted: '#b5c4b1', line: '#405143',
  green: '#c7ed81', softGreen: '#273728',
  action: '#d9f36a', onAction: '#19251c',
  red: '#ffaaa3', warning: '#ffca89', warningBg: '#3b2b1d',
};
export type Colors = typeof light;

function createUI(colors: Colors) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.paper },
    authContainer: {
      flexGrow: 1,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      padding: 26,
      justifyContent: 'center',
      gap: 18,
    },
    logo: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: colors.hero,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoText: { color: colors.lime, fontSize: 31, fontWeight: '900' },
    eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
    largeTitle: {
      fontSize: 42,
      lineHeight: 47,
      letterSpacing: -1.8,
      fontWeight: '800',
      color: colors.ink,
    },
    title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
    subtitle: { color: colors.muted, fontSize: 15, lineHeight: 23 },
    card: {
      borderRadius: 22,
      padding: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      gap: 10,
      marginBottom: 12,
    },
    label: { fontSize: 12, color: colors.muted, fontWeight: '700', marginTop: 8 },
    input: {
      backgroundColor: colors.field,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 12,
      padding: 14,
      fontSize: 15,
      color: colors.ink,
      minHeight: 48,
    },
    button: {
      backgroundColor: colors.action,
      minHeight: 50,
      padding: 14,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    buttonText: { color: colors.onAction, fontWeight: '800', fontSize: 14 },
    secondary: {
      borderColor: colors.line,
      borderWidth: 1,
      padding: 13,
      borderRadius: 13,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 6,
    },
    secondaryText: { color: colors.green, fontSize: 13, fontWeight: '700' },
    link: {
      color: colors.green,
      paddingVertical: 10,
      textAlign: 'center',
      fontWeight: '700',
      fontSize: 12,
    },
    body: { color: colors.muted, fontSize: 13, lineHeight: 21 },
    caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    message: { color: colors.warning, fontSize: 12, lineHeight: 18 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
    chip: {
      paddingVertical: 12,
      paddingHorizontal: 17,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    chipActive: { backgroundColor: colors.action, borderColor: colors.action },
    chipText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
    chipTextActive: { color: colors.onAction },
  });
}

const themes = {
  light: { colors: light, ui: createUI(light) },
  dark: { colors: dark, ui: createUI(dark) },
};
export type AppearanceMode = 'system' | 'light' | 'dark';
export const ThemeContext = createContext({
  ...themes.light,
  mode: 'system' as AppearanceMode,
  dark: false,
  setMode: (_mode: AppearanceMode) => {},
});
export function useTheme() {
  return useContext(ThemeContext);
}

export function getTheme(isDark: boolean) {
  return isDark ? themes.dark : themes.light;
}

export function themed<T>(create: (colors: Colors, ui: ReturnType<typeof createUI>) => T) {
  const day = create(light, themes.light.ui);
  const night = create(dark, themes.dark.ui);
  return function useStyles() {
    return useTheme().dark ? night : day;
  };
}
