import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AutomaticCounter } from './automatic-counter';
import {
  FormSession,
  type FormFeedback,
  type FormSample,
  type SupportedMovement,
} from './form-analysis';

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
export function usePoseSession(exercise: SupportedMovement, automatic = false) {
  const [initialEngine] = useState(() =>
    automatic ? new AutomaticCounter() : new FormSession(exercise),
  );
  const engine = useRef(initialEngine);
  const live = useRef(false);
  const mounted = useRef(true);
  const lastFrame = useRef(0);
  const metrics = useRef({ receivedFrames: 0, clearFrames: 0, durationMs: 0, started: 0 });
  const [active, setActive] = useState(false);
  const [feedback, setFeedback] = useState<FormFeedback>(initialPoseFeedback());
  const stop = useCallback((title = 'Camera paused') => {
    if (metrics.current.started) metrics.current.durationMs += Date.now() - metrics.current.started;
    metrics.current.started = 0;
    live.current = false;
    engine.current.resetTracking();
    setActive(false);
    setFeedback({
      ...initialPoseFeedback(engine.current.reps),
      title,
      observation: 'No current movement assessment is shown while the camera is paused.',
    });
  }, []);
  const reset = (nextExercise = exercise, auto = automatic) => {
    metrics.current = { receivedFrames: 0, clearFrames: 0, durationMs: 0, started: 0 };
    live.current = false;
    engine.current = auto ? new AutomaticCounter() : new FormSession(nextExercise);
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
    if (!metrics.current.started) metrics.current.started = Date.now();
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
    metrics.current.receivedFrames += 1;
    if (next.status !== 'untracked') metrics.current.clearFrames += 1;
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
    suggestion: () =>
      engine.current instanceof AutomaticCounter ? engine.current.suggestion : null,
    heartbeat: () => {
      lastFrame.current = Date.now();
    },
    metrics: () => ({
      receivedFrames: metrics.current.receivedFrames,
      clearFrames: metrics.current.clearFrames,
      durationSeconds: Math.min(
        28800,
        Math.floor(
          (metrics.current.durationMs +
            (metrics.current.started ? Date.now() - metrics.current.started : 0)) /
            1000,
        ),
      ),
    }),
  };
}
