export type SupportedMovement = 'Squat' | 'Push-up' | 'Biceps curl';
export type Point = { x: number; y: number; z?: number; visibility: number };
export type PoseSide = {
  motionAngles?: Partial<Record<'shoulder' | 'hip' | 'elbow' | 'knee', number>>;
  recognition?: { shoulder: Point; hip: Point; knee: Point; ankle: Point; elbow: Point; wrist: Point };
};
export type FormSample = PoseSide & {
  otherSide?: PoseSide;
  timestamp: number;
  angle?: number;
  joints: Point[];
  shoulder?: Point;
  hip?: Point;
  ankle?: Point;
};
export type FormFeedback = {
  status: 'tracking' | 'adjust' | 'untracked' | 'calibrating';
  phase: string;
  reps: number;
  title: string;
  observation: string;
  adjustment: string;
  positives: string[];
};

// Scale- and rotation-independent distance to the shoulder–ankle segment in model
// world coordinates. This is a heuristic cue, not a validated biomechanical test.
export function bodyLineRatio(shoulder: Point, hip: Point, ankle: Point) {
  const a = [shoulder.x, shoulder.y, shoulder.z ?? 0];
  const b = [ankle.x, ankle.y, ankle.z ?? 0];
  const p = [hip.x, hip.y, hip.z ?? 0];
  if (![...a, ...b, ...p].every(Number.isFinite)) return null;
  const ab = b.map((v, i) => v - a[i]);
  const ap = p.map((v, i) => v - a[i]);
  const lengthSq = ab.reduce((s, v) => s + v * v, 0);
  if (lengthSq < 0.0001) return null;
  const t = ap.reduce((s, v, i) => s + v * ab[i], 0) / lengthSq;
  if (t <= 0 || t >= 1) return null;
  return Math.sqrt(p.reduce((s, v, i) => s + (v - (a[i] + t * ab[i])) ** 2, 0) / lengthSq);
}

export class FormSession {
  reps = 0;
  private phase = 'Set up';
  private stable = 0;
  private lineWarnings = 0;
  private lastTime = -1;
  private started = 0;
  private bottom = false;
  private angles: number[] = [];
  constructor(readonly exercise: SupportedMovement) {}
  restartTracking() {
    this.resetTracking();
    this.lastTime = -1;
  }
  resetTracking() {
    this.phase = 'Set up';
    this.stable = 0;
    this.started = 0;
    this.bottom = false;
    this.angles = [];
    this.lineWarnings = 0;
  }
  private feedback(
    status: FormFeedback['status'],
    title: string,
    observation: string,
    adjustment: string,
    positives: string[] = [],
  ): FormFeedback {
    return {
      status,
      phase: this.phase,
      reps: this.reps,
      title,
      observation,
      adjustment,
      positives,
    };
  }
  update(sample: FormSample): FormFeedback {
    const gap = sample.timestamp - this.lastTime;
    if (!Number.isFinite(sample.timestamp) || sample.timestamp <= this.lastTime) {
      this.resetTracking();
      return this.feedback(
        'untracked',
        'Waiting for a fresh frame',
        'Tracking timestamps are not usable.',
        'Pause and restart the camera.',
      );
    }
    this.lastTime = sample.timestamp;
    if (gap > 1200) this.resetTracking();
    const bodyTracked = [sample.shoulder, sample.hip, sample.ankle].every(
      (p) => p && Number.isFinite(p.visibility) && p.visibility >= 0.7 &&
        [p.x, p.y, p.z ?? 0].every(Number.isFinite),
    );
    if (
      (this.exercise === 'Push-up' && !bodyTracked) ||
      sample.joints.length < (this.exercise === 'Push-up' ? 5 : 4) ||
      sample.joints.some(
        (p) =>
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          !Number.isFinite(p.visibility) ||
          p.visibility < 0.7 ||
          p.x < 0.02 ||
          p.x > 0.98 ||
          p.y < 0.02 ||
          p.y > 0.98,
      ) ||
      sample.angle == null ||
      !Number.isFinite(sample.angle) ||
      sample.angle < 0 ||
      sample.angle > 180
    ) {
      this.resetTracking();
      return this.feedback(
        'untracked',
        'Reposition before continuing',
        'One or more required joints are hidden, clipped, or uncertain. No form assessment is shown.',
        'Keep the full body in view, use even lighting, and turn side-on. Rep counting pauses until tracking recovers.',
      );
    }
    this.stable += 1;
    this.angles = [...this.angles.slice(-2), sample.angle];
    const angle = this.angles.reduce((s, n) => s + n, 0) / this.angles.length;
    if (this.stable < 3)
      return this.feedback(
        'calibrating',
        'Hold your starting position',
        'Checking a few clear frames before giving movement cues.',
        this.exercise === 'Squat'
          ? 'Stand comfortably upright and keep your whole side visible.'
          : this.exercise === 'Biceps curl'
            ? 'Start with the visible arm comfortably extended, shoulder to hip in view.'
            : 'Set up side-on with your shoulder, hip, and ankle visible.',
      );
    let ratio: number | null = null;
    if (this.exercise === 'Push-up') {
      ratio = bodyLineRatio(sample.shoulder!, sample.hip!, sample.ankle!);
      if (ratio === null) {
        this.resetTracking();
        return this.feedback(
          'untracked',
          'Body line not assessed',
          'The shoulder–hip–ankle geometry is ambiguous.',
          'Keep your whole body visible in a clear side view.',
        );
      }
      this.lineWarnings = ratio > 0.14 ? this.lineWarnings + 1 : 0;
      if (this.lineWarnings >= 3) {
        this.phase = 'Set up';
        this.started = 0;
        this.bottom = false;
        return this.feedback(
          'adjust',
          'Check your hip position',
          'The tracked hip has moved away from the shoulder-to-ankle line across several frames.',
          'Brace gently and move your torso and hips together. If that is difficult, stop the set and practise an easier wall or stable incline variation.',
        );
      }
    }
    const curl = this.exercise === 'Biceps curl';
    const top = this.exercise === 'Squat' ? 155 : 150;
    if (this.phase === 'Set up') {
      if (angle < top)
        return this.feedback(
          'calibrating',
          curl ? 'Start with your arm extended' : 'Start at the top of the movement',
          'A complete repetition needs a clear starting position.',
          'Return to a comfortable starting position before beginning. This pose is not automatically an error.',
        );
      this.phase = 'Ready';
    }
    let title = 'Starting position tracked';
    let observation =
      this.exercise === 'Squat'
        ? 'The visible leg is near an upright starting position.'
        : curl ? 'The visible arm is near its extended starting position.' : 'The visible elbow is near the top position.';
    if (angle < top - 10 && this.phase === 'Ready') {
      this.phase = curl ? 'Curling' : 'Lowering';
      this.started = sample.timestamp;
      this.bottom = false;
    }
    if (this.phase !== 'Ready') {
      if (angle <= (curl ? 65 : 110)) {
        this.bottom = true;
        this.phase = curl ? 'Curled position' : 'Lower position';
      } else if (this.bottom && angle < top) this.phase = 'Returning';
      if (angle >= top) {
        const duration = sample.timestamp - this.started;
        if (this.bottom && duration >= 800 && duration <= 12000) {
          this.reps += 1;
          title = 'Movement cycle counted';
          observation =
            'A visible top-to-lower-to-top cycle was tracked. This does not certify overall form.';
        } else {
          title = 'Cycle not counted';
          observation = !this.bottom
            ? 'The counting range was not fully tracked. Your comfortable range may differ; do not force a deeper movement for a count.'
            : duration < 800
              ? 'The tracked cycle was too brief for a reliable count. Use a controlled pace, then reset at the starting position.'
              : 'The movement exceeded the counting window. Pause and return to your starting position when comfortable.';
        }
        this.phase = 'Ready';
        this.bottom = false;
        this.started = 0;
      } else {
        title = this.phase;
        observation =
          this.exercise === 'Squat'
            ? 'The visible knee angle is changing through the movement.'
            : 'The visible elbow angle is changing through the movement.';
      }
      if (this.started && sample.timestamp - this.started > 12000) {
        this.resetTracking();
        return this.feedback(
          'calibrating',
          'Reset after the pause',
          'This movement took longer than the counting window.',
          'Return to your starting position when comfortable. Nothing about this pause indicates an injury.',
        );
      }
    }
    const positives = ['Required joints are currently visible'];
    if (ratio !== null && ratio <= 0.1)
      positives.push('Tracked shoulder, hip, and ankle are approximately aligned');
    return this.feedback(
      'tracking',
      title,
      observation,
      this.exercise === 'Squat'
        ? 'Move at a controlled pace and use a comfortable depth. The camera does not verify foot pressure, front-view knee tracking, or spinal detail.'
        : curl
          ? 'Curl and return with control. Only the selected arm is counted; load, shoulder movement and overall technique are not assessed.'
          : 'Keep your trunk controlled as you lower and press. The camera cannot confirm wrist comfort, shoulder loading, or every aspect of technique.',
      positives,
    );
  }
}
