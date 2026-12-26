import { randomUUID } from 'expo-crypto';
import { useFitnessData } from '../lib/fitness-context';
import { addFormHistory } from '../lib/form-history';
import { appendCounterSet, COUNTER_MOVEMENTS, type CounterSet } from '../lib/rep-counter';
import { saveDiaryChange } from '../lib/diary-save';

export function useCounterSave() {
  const { save } = useFitnessData();
  return async (draft: CounterSet) => {
    const id = draft.sessionId ?? randomUUID();
    const exerciseId = COUNTER_MOVEMENTS[draft.exercise].id;
    await saveDiaryChange(save, (current) => {
      if (current.formHistory?.some((r) => r.id === id)) return current;
      const trainingLogs = appendCounterSet(current.trainingLogs, draft);
      const frames = draft.receivedFrames ?? 0;
      const formHistory = addFormHistory(current.formHistory, {
        id,
        exerciseId,
        createdAt: new Date().toISOString(),
        source: frames ? 'on-device' : 'manual',
        trackedReps: frames ? (draft.trackedReps ?? 0) : 0,
        reviewedReps: +draft.reps,
        independentlyCounted: draft.independentlyCounted === true,
        receivedFrames: frames,
        clearFrames: draft.clearFrames ?? 0,
        durationSeconds: draft.durationSeconds ?? 0,
        formScore: null,
      });
      return { ...current, trainingLogs, formHistory };
    });
  };
}
