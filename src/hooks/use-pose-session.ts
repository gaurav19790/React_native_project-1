import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  FormSession,
  type FormFeedback,
  type FormSample,
  type SupportedMovement,
} from '../lib/form-analysis';

export const initialPoseFeedback = (reps = 0): FormFeedback => ({
  status: 'untracked',
  phase: 'Set up',
  reps,
  title: 'No live assessment yet',
  observation: 'Read the setup guide, then start the supported on-device camera when ready.',
  adjustment: 'Use a comfortable, controlled movement. Stop if you feel pain or become unwell.',
  positives: [],
});

// Shared by guidance and counters so interruption cannot complete a partial cycle.
export function usePoseSession(exercise: SupportedMovement) {
  const engine = useRef(new FormSession(exercise));
  const live = useRef(false);
  const mounted = useRef(true);
  const lastFrame = useRef(0);
  const [active, setActive] = useState(false);
  const [feedback, setFeedback] = useState<FormFeedback>(initialPoseFeedback());
  const stop = useCallback((title = 'Camera paused') => {
    live.current = false;
    engine.current.resetTracking();
    setActive(false);
    setFeedback({
      ...initialPoseFeedback(engine.current.reps),
      title,
      observation: 'No current movement assessment is shown while the camera is paused.',
    });
  }, []);
  const reset = (nextExercise = exercise) => {
    live.current = false;
    engine.current = new FormSession(nextExercise);
    setActive(false);
    setFeedback(initialPoseFeedback());
  };
  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop();
    });
    const timer = setInterval(() => {
      if (live.current && Date.now() - lastFrame.current > 1800) {
        engine.current.resetTracking();
        setFeedback({
          ...initialPoseFeedback(engine.current.reps),
          title: 'Waiting for clear tracking',
          observation: 'No fresh pose has arrived. Counting pauses and previous cues are cleared.',
          adjustment: 'Keep the required joints visible. Reposition or restart the camera.',
        });
      }
    }, 600);
    return () => {
      mounted.current = false;
      live.current = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [stop]);
  const invalidate = (title: string) => {
    if (!mounted.current || !live.current) return;
    engine.current.resetTracking();
    setFeedback({
      ...initialPoseFeedback(engine.current.reps),
      title,
      observation: 'No current movement assessment is shown until clear tracking recovers.',
    });
  };
  const onActiveChange = (value: boolean) => {
    if (!mounted.current) return;
    if (!value || (AppState.currentState && AppState.currentState !== 'active')) {
      stop();
      return;
    }
    engine.current.restartTracking();
    lastFrame.current = Date.now();
    live.current = true;
    setFeedback({
      ...initialPoseFeedback(engine.current.reps),
      title: 'Waiting for clear tracking',
    });
    setActive(true);
  };
  const sample = (frame: FormSample) => {
    if (!mounted.current || !live.current) return;
    lastFrame.current = Date.now();
    const next = engine.current.update(frame);
    setFeedback((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  };
  return {
    active,
    feedback,
    stop,
    reset,
    sample,
    onActiveChange,
    invalidate,
    count: () => engine.current.reps,
  };
}
