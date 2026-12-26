import type { FormFeedback, FormSample, Point, SupportedMovement } from './form-analysis';
import { MovementRecognizer } from './movement-recognition';

type Channel = 'elbow' | 'knee' | 'hip' | 'shoulder';
const channels: Channel[] = ['elbow', 'knee', 'hip', 'shoulder'];

function visible(p: Point) {
  return p.visibility >= 0.7 && p.x > 0.02 && p.x < 0.98 && p.y > 0.02 && p.y < 0.98;
}

type Cycle = { origin: number; started: number; peak: number; direction: number; samples: number[] };
export class AutomaticCounter {
  reps = 0;
  suggestion: SupportedMovement | null = null;
  private recognizer = new MovementRecognizer();
  private partial = new Map<Channel, Cycle>();
  private locked?: Channel;
  private last = -1;

  resetTracking() {
    this.partial.clear();
    this.recognizer.reset();
    this.last = -1;
    if (!this.reps) this.suggestion = null;
  }
  restartTracking() { this.resetTracking(); }

  update(frame: FormSample): FormFeedback {
    const time = frame.timestamp;
    const points = frame.recognition;
    const feedback = (status: FormFeedback['status'], title: string): FormFeedback => ({
      status, title, reps: this.reps, phase: this.locked ? 'Counting' : 'Finding motion',
      adjustment: 'Keep the moving joints visible. Return to your starting position each rep.',
      observation: '', positives: [],
    });
    if (!points || !Number.isFinite(time) || time <= this.last) {
      this.resetTracking();
      return feedback('untracked', 'Waiting for a clear side view');
    }
    if (this.last >= 0 && time - this.last > 900) this.resetTracking();
    this.last = time;
    const required = {
      elbow: [points.shoulder, points.elbow, points.wrist],
      shoulder: [points.hip, points.shoulder, points.elbow],
      hip: [points.shoulder, points.hip, points.knee],
      knee: [points.hip, points.knee, points.ankle],
    };
    const detected = this.recognizer.update(frame);
    if (!this.reps) this.suggestion = detected ?? this.suggestion;
    let tracked = false;
    let completed: Channel | undefined;
    let largest = 0;
    for (const key of channels) {
      if (this.locked && key !== this.locked) continue;
      const angle = frame.motionAngles?.[key];
      if (angle == null || !(angle >= 0 && angle <= 180) || !required[key].every(visible)) {
        this.partial.delete(key);
        continue;
      }
      tracked = true;
      const cycle = this.partial.get(key);
      if (!cycle) {
        this.partial.set(key, { origin: angle, started: time, peak: 0, direction: 0, samples: [angle] });
        continue;
      }
      cycle.samples = [...cycle.samples.slice(-2), angle];
      if (cycle.samples.length < 3) continue;
      const mean = cycle.samples.reduce((sum, value) => sum + value, 0) / 3;
      const delta = mean - cycle.origin;
      if (!cycle.direction) {
        if (Math.abs(delta) >= 12) {
          cycle.direction = Math.sign(delta);
          cycle.started = time;
        }
        continue;
      }
      const distance = delta * cycle.direction;
      cycle.peak = Math.max(cycle.peak, distance);
      if (time - cycle.started > 12000 || distance < -15) {
        this.partial.delete(key);
        continue;
      }
      if (distance <= 12) {
        if (cycle.peak >= 35 && time - cycle.started >= 450 && cycle.peak > largest) {
          completed = key;
          largest = cycle.peak;
        }
        cycle.direction = 0;
        cycle.peak = 0;
      }
    }
    if (completed) {
      this.locked = completed;
      this.reps++;
      return feedback('tracking', 'Rep counted');
    }
    if (!tracked) {
      this.resetTracking();
      return feedback('untracked', 'Show the moving joints to the camera');
    }
    return feedback('tracking', this.locked ? 'Tracking your movement' : 'Start from a steady position');
  }
}
