import type { FormFeedback, FormSample, Point, SupportedMovement } from './form-analysis';
import { MovementRecognizer } from './movement-recognition';

type Channel = 'elbow' | 'knee' | 'hip' | 'shoulder';
const channels: Channel[] = ['elbow', 'knee', 'hip', 'shoulder'];

function visible(p: Point) {
  return p.visibility >= 0.7 && p.x > 0.02 && p.x < 0.98 && p.y > 0.02 && p.y < 0.98;
}

type Cycle = {
  origin: number;
  started: number;
  peak: number;
  direction: number;
  samples: number[];
  ready: boolean;
};
function lane() {
  return { recognizer: new MovementRecognizer(), partial: new Map<Channel, Cycle>() };
}

function matches(movement: SupportedMovement, channel: Channel) {
  return movement === 'Squat' ? channel === 'knee' || channel === 'hip' : channel === 'elbow';
}

// Process both halves of the same pose independently. We never complete one arm's
// partial movement with the other arm, or count a two-sided squat twice.
export class AutomaticCounter {
  reps = 0;
  suggestion: SupportedMovement | null = null;
  private lanes = [lane(), lane()];
  private locked?: Channel;
  private last = -1;

  resetTracking() {
    for (const side of this.lanes) {
      side.partial.clear();
      side.recognizer.reset();
    }
    this.last = -1;
    if (!this.reps) this.suggestion = null;
  }
  restartTracking() {
    this.resetTracking();
  }

  update(frame: FormSample): FormFeedback {
    const time = frame.timestamp;
    const feedback = (status: FormFeedback['status'], title: string): FormFeedback => ({
      status,
      title,
      reps: this.reps,
      phase: this.locked ? 'Counting' : 'Finding motion',
      adjustment: 'Keep the moving joints visible. Return to your starting position each rep.',
      observation: this.suggestion ?? '',
      positives: [],
    });
    if (!Number.isFinite(time) || time <= this.last) {
      this.resetTracking();
      return feedback('untracked', 'Waiting for a clear side view');
    }
    if (this.last >= 0 && time - this.last > 900) this.resetTracking();
    this.last = time;
    let tracked = false;
    let ready = false;
    let moving = false;
    let completed: Channel | undefined;
    let largest = 0;
    const patterns = new Set<SupportedMovement>();
    const samples = [frame, frame.otherSide];
    for (const [index, { partial, recognizer }] of this.lanes.entries()) {
      const sample = samples[index];
      const points = sample?.recognition;
      if (!sample || !points) {
        partial.clear();
        recognizer.reset();
        continue;
      }
      const required = {
        elbow: [points.shoulder, points.elbow, points.wrist],
        shoulder: [points.hip, points.shoulder, points.elbow],
        hip: [points.shoulder, points.hip, points.knee],
        knee: [points.hip, points.knee, points.ankle],
      };
      const detected = recognizer.update({ timestamp: time, joints: [], recognition: points });
      if (detected) patterns.add(detected);
      for (const key of channels) {
        if (this.locked && key !== this.locked) continue;
        const angle = sample.motionAngles?.[key];
        if (angle == null || !(angle >= 0 && angle <= 180) || !required[key].every(visible)) {
          partial.delete(key);
          continue;
        }
        tracked = true;
        const cycle = partial.get(key);
        if (!cycle) {
          partial.set(key, {
            origin: angle,
            started: time,
            peak: 0,
            direction: 0,
            samples: [angle],
            ready: false,
          });
          continue;
        }
        cycle.samples = [...cycle.samples.slice(-2), angle];
        if (cycle.samples.length < 3) continue;
        const mean = cycle.samples.reduce((sum, value) => sum + value, 0) / 3;
        if (!cycle.ready) {
          if (Math.max(...cycle.samples) - Math.min(...cycle.samples) > 10) continue;
          cycle.origin = mean;
          cycle.ready = true;
        }
        ready = true;
        const delta = mean - cycle.origin;
        if (!cycle.direction) {
          if (Math.abs(delta) >= 12) {
            cycle.direction = Math.sign(delta);
            cycle.started = time;
          }
          continue;
        }
        const distance = delta * cycle.direction;
        moving = true;
        cycle.peak = Math.max(cycle.peak, distance);
        if (time - cycle.started > 12000 || distance < -15) {
          partial.delete(key);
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
    }
    if (completed) {
      this.locked = completed;
      this.reps++;
      // A slightly delayed return on the other side belongs to this same rep.
      for (const { partial } of this.lanes) {
        if (partial.get(completed)?.direction) partial.delete(completed);
      }
    }
    // Recognition needs more frames than a quick first rep. Keep listening
    // after that rep, but never infer equipment or switch a confirmed pattern.
    const [pattern] = patterns;
    if (
      patterns.size > 1 ||
      (this.locked && this.suggestion && !matches(this.suggestion, this.locked))
    ) {
      this.suggestion = null;
    } else if (pattern && (!this.locked || matches(pattern, this.locked))) {
      this.suggestion ??= pattern;
    }
    if (completed) return feedback('tracking', 'Rep counted');
    if (!tracked) {
      this.resetTracking();
      return feedback('untracked', 'Show the moving joints to the camera');
    }
    if (!ready) return feedback('calibrating', 'Hold still briefly');
    if (moving) return feedback('tracking', 'Return to your starting position');
    return feedback('tracking', this.locked ? 'Ready for the next rep' : 'Ready to start');
  }
}
