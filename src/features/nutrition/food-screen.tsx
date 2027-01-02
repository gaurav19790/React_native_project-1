import NutritionTracker from './ui/nutrition-tracker';
import AIMealPlan from './ui/ai-meal-plan';
import type { LoggedMeal } from '../../data/default-profile';
import { DiaryUnavailableError, saveDiaryChange } from '../../state/diary-save';
import type { MainTabProps } from '../../navigation/use-main-tabs';
import { useMembership } from '../membership/membership-provider';
import { canUseNutritionTracking } from '../membership/feature-access';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../shared/ui/theme';

export default function FoodScreen({
  setFoodEntryOpen,
  plan,
  profile,
  state,
  persistState,
  today,
  setOfferOpen,
}: MainTabProps['food']) {
  const {status:membership}=useMembership();
  const {ui}=useTheme();
  const premium=canUseNutritionTracking(membership);
  // A device write is optimistic. Roll back only this meal if its save or removal fails.
  const changeMeal = async (id: string, meal?: LoggedMeal) => {
    if (!premium) throw new Error('Subscribe to Coach Plus to use nutrition tracking.');
    let previous: LoggedMeal | undefined;
    let index = -1;
    const write = persistState((current) => {
      index = current.meals.findIndex((entry) => entry.id === id);
      previous = current.meals[index];
      const meals = current.meals.filter((entry) => entry.id !== id);
      if (meal) meals.push(meal);
      return { ...current, meals };
    });
    if (!write) throw new DiaryUnavailableError();
    try {
      await write;
    } catch (error) {
      await persistState((current) => {
        if (current.meals.find((entry) => entry.id === id) !== meal) return current;
        const meals = current.meals.filter((entry) => entry.id !== id);
        if (previous) meals.splice(index, 0, previous);
        return { ...current, meals };
      })?.catch(() => {});
      throw error;
    }
  };
  if (membership==='unknown') return <View style={ui.card}>
    <Text style={ui.title}>Your nutrition membership</Text>
    <Text style={ui.body}>Checking your access…</Text>
    <Pressable accessibilityRole="button" onPress={()=>setOfferOpen(true)} style={ui.secondary}><Text style={ui.secondaryText}>Membership & restore purchases</Text></Pressable>
  </View>;
  return (
    <><NutritionTracker
      key={premium?'full-nutrition':'free-scanner'}
      scannerOnly={!premium}
      onUpgrade={()=>setOfferOpen(true)}
      onEntryOpenChange={setFoodEntryOpen}
      mealIdeas={plan.diet.meals}
      profile={profile}
      meals={state.meals}
      savedMeals={state.savedMeals}
      onSavedMeals={(update) =>
        saveDiaryChange(persistState, (current) => ({
          ...current,
          savedMeals: update(current.savedMeals),
        }))
      }
      today={today}
      onSave={(meal) => changeMeal(meal.id, meal)}
      onRemove={(id) => changeMeal(id)}
    />{premium&&<AIMealPlan profile={profile} />}</>
  );
}
