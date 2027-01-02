import { randomUUID } from 'expo-crypto';
import { useFitnessData } from '../../state/fitness-context';
import { addFormHistory } from './form-history';
import { appendCounterSet, counterMovement, type CounterSet } from './rep-counter';
import { saveDiaryChange } from '../../state/diary-save';
import { activeSession } from '../workouts/workout-session';

export function useCounterSave() {
  const { save } = useFitnessData();
  return async (draft: CounterSet) => {
    const id = draft.sessionId ?? randomUUID();
    const exerciseId = counterMovement(draft)?.id;
    if (!exerciseId) throw new Error('Choose the exercise you performed.');
    await saveDiaryChange(save, (current) => {
      if (current.formHistory?.some((r) => r.id === id)) return current;
      const workoutSessionId = activeSession(current.workoutSessions, draft.date)?.id;
      const trainingLogs = appendCounterSet(current.trainingLogs, { ...draft, workoutSessionId });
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
