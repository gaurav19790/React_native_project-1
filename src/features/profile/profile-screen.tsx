import { useTheme } from '../../shared/ui/theme';
import BirthDatePicker from '../../shared/ui/birth-date-picker';
import ProfileQuickActions from './ui/profile-quick-actions';
import { AppearanceSettings } from '../../shared/ui/appearance';
import { Pressable, Text, TextInput, View } from 'react-native';
import AccountPanel from '../account/ui/account-panel';
import ProfileOverview from './ui/profile-overview';
import ProfileMembership from '../membership/ui/profile-membership';
import { ageFromBirthDate } from './profile';
import { FITNESS_GOALS, goalNutritionGuide } from './fitness-goals';
import { DietPreference, UserProfile, getNutritionTargets } from '../../data/default-profile';
import { Button, Pill, Card, Metric, Header } from '../../shared/ui/tab-elements';
import { moneylessNumber } from '../../shared/format';
import { useStyles } from '../../shared/ui/tab-styles';
import type { MainTabProps } from '../../navigation/use-main-tabs';
import { AI_ENABLED, AI_PROVIDER_LABEL } from '../../config/capabilities';

export default function ProfileScreen({
  profileForm,
  profileSaving,
  profileSaveError,
  profileSaveMessage,
  profileValidationError,
  profileDirty,
  discardProfileDraft,
  setAIConsent,
  patchProfileForm,
  session,
  profileSection,
  setProfileSection,
  state,
  save,
  status,
  sync,
  saveProfile,
}: MainTabProps['profile']) {
  const styles = useStyles();
  const { colors: COLORS } = useTheme();
  const draftTargets = getNutritionTargets(profileForm);
  const editNumber = (
    label: string,
    key: 'age' | 'heightCm' | 'weightKg' | 'targetWeightKg' | 'sessionDurationMinutes',
    suffix: string,
    decimal = false,
  ) => (
    <View style={styles.inputField} key={key}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.profileInputWrap}>
        <TextInput
          accessibilityLabel={label}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          value={profileForm[key] ? String(profileForm[key]) : ''}
          onChangeText={(text) =>
            patchProfileForm({ [key]: moneylessNumber(text) } as Partial<UserProfile>)
          }
          style={styles.input}
        />
        <Text style={styles.profileSuffix}>{suffix}</Text>
      </View>
    </View>
  );
  return (
    <View pointerEvents={profileSaving ? 'none' : 'auto'}>
      <Header eyebrow="YOUR SPACE" title="Profile" />
      <ProfileOverview
        profile={profileForm}
        email={session?.user.email}
        section={profileSection}
        onSelect={setProfileSection}
        membership={<ProfileMembership name={profileForm.name} />}
      />
      {profileSection === 'account' && (
        <AccountPanel state={state} save={save} syncStatus={status} onSync={() => sync(true)} />
      )}
      {profileSection === 'details' && <AppearanceSettings />}
      {profileSection !== 'account' && (
        <Text style={styles.profileIntro}>
          Edit your preferences, then save to update your plan.
        </Text>
      )}
      {profileSection !== 'account' && (profileSaveError || (profileDirty && profileValidationError)) ? (
        <Text accessibilityRole="alert" style={{ color: COLORS.red, marginBottom: 12 }}>{profileSaveError || profileValidationError}</Text>
      ) : null}
      {profileSection === 'training' && (
        <>
          <Text style={styles.sectionTitle}>Your goal</Text>
          <Card>
            <View style={styles.profileChoices}>
              {FITNESS_GOALS.map(({ value, label }) => (
                <Pill
                  key={value}
                  label={label}
                  active={profileForm.fitnessGoal === value}
                  onPress={() => patchProfileForm({ fitnessGoal: value })}
                />
              ))}
            </View>
            <Text style={styles.cardHint}>{goalNutritionGuide(profileForm)}</Text>
            <Text style={styles.cardHint}>Current weight: {state.profile.weightKg} kg</Text>
            {editNumber('Target weight', 'targetWeightKg', 'kg', true)}
          </Card>
          {AI_ENABLED && <Card>
            <Text style={styles.cardTitle}>AI assistance</Text>
            <Text style={styles.cardHint}>When you request guidance or a workout, your selected fitness preferences and health notes are sent to {AI_PROVIDER_LABEL}. Food photos and meal ideas ask for consent separately. You can turn this off at any time.</Text>
            <Pressable accessibilityRole="checkbox" accessibilityLabel="Allow AI assistance"
              accessibilityState={{ checked: profileForm.aiConsent }}
              onPress={() => setAIConsent(!profileForm.aiConsent)}
              style={{ minHeight: 48, justifyContent: 'center', paddingVertical: 8 }}>
              <Text style={styles.textLink}>{profileForm.aiConsent ? '☑' : '☐'} Allow AI assistance</Text>
            </Pressable>
          </Card>}
        </>
      )}
      {profileSection === 'details' && (
        <>
          <Text style={styles.sectionTitle}>About you</Text>
          <Card>
            {(['name', 'dateOfBirth', 'city', 'country'] as const).map((key) => (
              <View key={key}>
                <Text style={styles.inputLabel}>
                  {key === 'dateOfBirth' ? 'Date of birth' : key[0].toUpperCase() + key.slice(1)}
                </Text>
                {key === 'dateOfBirth' ? (
                  <BirthDatePicker
                    value={profileForm.dateOfBirth}
                    onChange={(dateOfBirth) =>
                      patchProfileForm({ dateOfBirth, age: ageFromBirthDate(dateOfBirth) })
                    }
                  />
                ) : (
                  <TextInput
                    accessibilityLabel={key}
                    style={[styles.profileInputWrap, { color: COLORS.ink, fontSize: 15 }]}
                    value={profileForm[key]}
                    onChangeText={(text) => patchProfileForm({ [key]: text })}
                  />
                )}
              </View>
            ))}
            <View style={styles.inputGrid}>
              {editNumber('Height', 'heightCm', 'cm')}
              {editNumber('Current weight', 'weightKg', 'kg', true)}
              {editNumber('Target weight', 'targetWeightKg', 'kg', true)}
            </View>
            <Text style={styles.inputLabel}>Gender</Text>
            <View style={styles.profileChoices}>
              {(['male', 'female'] as const).map((value) => (
                <Pill
                  key={value}
                  label={value === 'male' ? 'Male' : 'Female'}
                  active={profileForm.gender === value}
                  onPress={() => patchProfileForm({ gender: value })}
                />
              ))}
            </View>
          </Card>
        </>
      )}
      {profileSection === 'training' && (
        <>
          <Text style={styles.sectionTitle}>Training</Text>
          <Card>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.cardTitle}>Days each week</Text>
                <Text style={styles.cardHint}>Choose 2 to 7 sessions</Text>
              </View>
              <View style={styles.counter}>
                <Pressable
                  accessibilityLabel="Fewer workout days"
                  onPress={() =>
                    patchProfileForm({
                      workoutDaysPerWeek: Math.max(2, profileForm.workoutDaysPerWeek - 1),
                    })
                  }
                  style={styles.counterButton}
                >
                  <Text style={styles.counterText}>−</Text>
                </Pressable>
                <Text style={styles.counterValue}>{profileForm.workoutDaysPerWeek}</Text>
                <Pressable
                  accessibilityLabel="More workout days"
                  onPress={() =>
                    patchProfileForm({
                      workoutDaysPerWeek: Math.min(7, profileForm.workoutDaysPerWeek + 1),
                    })
                  }
                  style={styles.counterButton}
                >
                  <Text style={styles.counterText}>+</Text>
                </Pressable>
              </View>
            </View>
            <Text style={[styles.inputLabel, { marginTop: 17 }]}>Session length</Text>
            <View style={styles.profileChoices}>
              {[30, 45, 60, 75, 90].map((minutes) => (
                <Pill
                  key={minutes}
                  label={`${minutes} min`}
                  active={profileForm.sessionDurationMinutes === minutes}
                  onPress={() => patchProfileForm({ sessionDurationMinutes: minutes })}
                />
              ))}
            </View>
            <Text style={styles.inputLabel}>Location</Text>
            <View style={styles.profileChoices}>
              {(['gym', 'home', 'both'] as const).map((value) => (
                <Pill
                  key={value}
                  label={value === 'gym' ? 'Gym' : value === 'home' ? 'Home' : 'Both'}
                  active={profileForm.workoutLocation === value}
                  onPress={() =>
                    patchProfileForm({
                      workoutLocation: value,
                      availableEquipment:
                        value === 'home'
                          ? []
                          : ['dumbbells', 'barbell', 'cable_machine', 'machines'],
                    })
                  }
                />
              ))}
            </View>
            <Text style={styles.inputLabel}>Available equipment</Text>
            <View style={styles.profileChoices}>
              {['dumbbells', 'barbell', 'cable_machine', 'machines'].map((value) => (
                <Pill
                  key={value}
                  label={value === 'machines' ? 'Gym machines' : value.replace('_', ' ')}
                  active={profileForm.availableEquipment.includes(value)}
                  onPress={() =>
                    patchProfileForm({
                      availableEquipment: profileForm.availableEquipment.includes(value)
                        ? profileForm.availableEquipment.filter((item) => item !== value)
                        : [...profileForm.availableEquipment, value],
                    })
                  }
                />
              ))}
            </View>
            <Text style={styles.inputLabel}>Experience</Text>
            <View style={styles.profileChoices}>
              {(['beginner', 'intermediate', 'advanced'] as const).map((value) => (
                <Pill
                  key={value}
                  label={value[0].toUpperCase() + value.slice(1)}
                  active={profileForm.experienceLevel === value}
                  onPress={() => patchProfileForm({ experienceLevel: value })}
                />
              ))}
            </View>
          </Card>
          <Button
            label="Update onboarding & preferences"
            secondary
            onPress={() => save({ ...state, onboardingComplete: false })}
          />
        </>
      )}
      {profileSection === 'nutrition' && (
        <>
          <Text style={styles.sectionTitle}>Nutrition</Text>
          <Card>
            <Text style={styles.inputLabel}>Daily activity</Text>
            <View style={styles.profileChoices}>
              {(
                [
                  ['sedentary', 'Mostly sitting'],
                  ['lightly_active', 'Light'],
                  ['moderately_active', 'Moderate'],
                  ['very_active', 'Very active'],
                ] as [UserProfile['activityLevel'], string][]
              ).map(([value, label]) => (
                <Pill
                  key={value}
                  label={label}
                  active={profileForm.activityLevel === value}
                  onPress={() => patchProfileForm({ activityLevel: value })}
                />
              ))}
            </View>
            <Text style={styles.inputLabel}>Food preference</Text>
            <View style={styles.profileChoices}>
              {(
                [
                  ['vegetarian', 'Vegetarian'],
                  ['omnivore', 'No restrictions'],
                ] as [DietPreference, string][]
              ).map(([value, label]) => (
                <Pill
                  key={value}
                  label={label}
                  active={profileForm.dietPreference === value}
                  onPress={() => patchProfileForm({ dietPreference: value })}
                />
              ))}
            </View>
          </Card>
          <Card style={styles.targetCard}>
            <Text style={styles.cardTitle}>Estimated daily targets</Text>
            <Text style={styles.cardHint}>These update when you save your profile.</Text>
            <View style={styles.macroRow}>
              <Metric label="Calories" value={draftTargets.calories} unit="kcal" />
              <Metric label="Protein" value={draftTargets.protein} unit="g" />
              <Metric
                label="BMI"
                value={
                  profileForm.heightCm > 0
                    ? (profileForm.weightKg / (profileForm.heightCm / 100) ** 2).toFixed(1)
                    : '—'
                }
              />
            </View>
          </Card>
          <Text style={styles.smallDisclaimer}>
            Calorie and macro targets are estimates, not medical advice. Adjust them with a
            qualified health professional when needed.
          </Text>
        </>
      )}
      {profileSection !== 'account' && <>
        {profileDirty && <Text style={styles.cardHint}>Unsaved changes</Text>}
        {!!profileSaveMessage && <Text accessibilityLiveRegion="polite" style={styles.cardHint}>{profileSaveMessage}</Text>}
        <Button label={profileSaving ? 'Saving profile…' : 'Save profile'} onPress={() => void saveProfile()}
          disabled={profileSaving || Boolean(profileValidationError) || (!profileDirty && !profileSaveError)} />
        {profileDirty && <Button label="Discard profile changes" secondary onPress={discardProfileDraft} disabled={profileSaving} />}
      </>}
      <ProfileQuickActions />
    </View>
  );
}
