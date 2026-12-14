import { createContext, useContext } from 'react';
export const AdsContext = createContext<{
  setScreenActive: (active: boolean) => void;
  workoutCompleted: () => Promise<void>;
}>({ setScreenActive: () => {}, workoutCompleted: async () => {} });
export const useWorkoutAds = () => useContext(AdsContext);
