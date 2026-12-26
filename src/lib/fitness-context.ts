import { createContext, useContext } from 'react';
import type { useFitnessStore } from '../hooks/use-fitness-store';

export const FitnessDataContext = createContext<ReturnType<typeof useFitnessStore> | null>(null);
export function useFitnessData() {
  const value = useContext(FitnessDataContext);
  if (!value) throw new Error('FitnessDataProvider is required.');
  return value;
}
