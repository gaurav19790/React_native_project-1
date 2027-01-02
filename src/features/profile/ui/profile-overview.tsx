import { useTheme } from '../../../shared/ui/theme';
import { Platform, Pressable, Text as NativeText, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import type { UserProfile } from '../../../data/default-profile';
import { goalLabel } from '../fitness-goals';
function Text({ style, ...props }: ComponentProps<typeof NativeText>) {
  return (
    <NativeText
      {...props}
      style={[Platform.OS === 'web' && { fontFamily: 'system-ui, sans-serif' }, style]}
    />
  );
}
export type ProfileSection = 'details' | 'training' | 'nutrition' | 'account';
export default function ProfileOverview({
  profile,
  email,
  section,
  onSelect,
  membership,
}: {
  profile: UserProfile;
  email?: string;
  section: ProfileSection;
  onSelect: (section: ProfileSection) => void;
  membership?: ReactNode;
}) {
  const { colors: COLORS } = useTheme();
  return (
    <>
      <View style={{ backgroundColor: COLORS.hero, borderRadius: 26, padding: 24, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 20,
              backgroundColor: COLORS.lime,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: '800', color: COLORS.onLime }}>
              {(profile.name.trim()[0] || 'G').toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: COLORS.onHero }}>
              {profile.name || 'Your profile'}
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.heroMuted }}>
              {email || 'Local demo · saved on this device'}
            </Text>
          </View>
        </View>
        <Text style={{ color: COLORS.lime, fontWeight: '700' }}>
          {goalLabel(profile.fitnessGoal)}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: 12,
            borderTopWidth: 1,
            borderTopColor: '#ffffff30',
            paddingTop: 15,
          }}
        >
          {[
            [`${profile.weightKg} kg`, 'Current'],
            [`${profile.targetWeightKg} kg`, 'Target'],
            [`${profile.workoutDaysPerWeek} / week`, 'Training'],
          ].map(([value, label]) => (
            <View key={label} style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: COLORS.onHero, fontSize: 18, fontWeight: '800' }}>{value}</Text>
              <Text style={{ color: COLORS.heroMuted, fontSize: 11 }}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
      {membership}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
        {(
          [
            ['details', 'Personal details', 'user'],
            ['training', 'Training preferences', 'activity'],
            ['nutrition', 'Nutrition targets', 'pie-chart'],
            ['account', 'Account & privacy', 'shield'],
          ] as const
        ).map(([key, label, icon]) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: section === key }}
            onPress={() => onSelect(key)}
            style={{
              width: '48%',
              flexGrow: 1,
              minHeight: 76,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: section === key ? COLORS.green : COLORS.line,
              backgroundColor: section === key ? COLORS.softGreen : COLORS.surface,
              padding: 14,
              gap: 8,
            }}
          >
            <Feather name={icon} size={19} color={COLORS.green} />
            <Text style={{ color: COLORS.ink, fontSize: 12, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}
