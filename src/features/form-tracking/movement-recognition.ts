import type { FormSample, Point, SupportedMovement } from './form-analysis';

function angle(a: Point, b: Point, c: Point) {
  const u = [a.x - b.x, a.y - b.y],
    v = [c.x - b.x, c.y - b.y];
  const length = Math.hypot(...u) * Math.hypot(...v);
  return length < 0.00001
    ? null
    : (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / length))) * 180) / Math.PI;
}
type Observation = {
  timestamp: number;
  knee: number;
  elbow: number;
  hipY: number;
  horizontal: boolean;
  upright: boolean;
  handsBelowShoulder: boolean;
};
const range = (values: number[]) => Math.max(...values) - Math.min(...values);

// Conservative pose-based suggestions, not a trained 25-exercise classifier.
// Guided rehearsal waits for confirmation. The generic counter estimates cycles independently.
export class MovementRecognizer {
  private rows: Observation[] = [];
  private candidate: SupportedMovement | null = null;
  private stable = 0;
  reset() {
    this.rows = [];
    this.candidate = null;
    this.stable = 0;
  }
  update(frame: FormSample): SupportedMovement | null {
    const p = frame.recognition;
    const last = this.rows.at(-1);
    if (
      !p ||
      !Number.isFinite(frame.timestamp) ||
      (last && (frame.timestamp <= last.timestamp || frame.timestamp - last.timestamp > 1200)) ||
      (['shoulder', 'hip', 'knee', 'ankle', 'elbow', 'wrist'] as const)
        .map((k) => p[k])
        .some(
          (v) =>
            !v ||
            !Number.isFinite(v.visibility) ||
            v.visibility < 0.7 ||
            !Number.isFinite(v.x) ||
            !Number.isFinite(v.y) ||
            v.x < 0.02 ||
            v.x > 0.98 ||
            v.y < 0.02 ||
            v.y > 0.98,
        )
    ) {
      this.reset();
      return null;
    }
    const knee = angle(p.hip, p.knee, p.ankle),
      elbow = angle(p.shoulder, p.elbow, p.wrist);
    if (knee === null || elbow === null) {
      this.reset();
      return null;
    }
    const bodyX = Math.abs(p.shoulder.x - p.ankle.x),
      bodyY = Math.abs(p.shoulder.y - p.ankle.y);
    const torsoX = Math.abs(p.shoulder.x - p.hip.x),
      torsoY = p.hip.y - p.shoulder.y;
    this.rows = [
      ...this.rows.filter((r) => frame.timestamp - r.timestamp <= 4500),
      {
        timestamp: frame.timestamp,
        knee,
        elbow,
        hipY: p.hip.y,
        horizontal: bodyX > 0.25 && bodyY < bodyX * 0.45,
        upright: torsoY > 0.08 && torsoY > torsoX * 0.5 && p.ankle.y > p.hip.y,
        handsBelowShoulder: p.wrist.y > p.shoulder.y + 0.01,
      },
    ];
    if (this.rows.length < 8 || frame.timestamp - this.rows[0].timestamp < 1000) return null;
    const share = (test: (r: Observation) => boolean) =>
      this.rows.filter(test).length / this.rows.length;
    const knees = this.rows.map((r) => r.knee),
      elbows = this.rows.map((r) => r.elbow),
      hips = this.rows.map((r) => r.hipY);
    let next: SupportedMovement | null = null;
    if (
      share((r) => r.horizontal && r.handsBelowShoulder) >= 0.85 &&
      Math.min(...knees) >= 145 &&
      range(elbows) >= 35
    )
      next = 'Push-up';
    else if (
      share((r) => r.upright) >= 0.85 &&
      range(knees) >= 30 &&
      Math.min(...knees) < 135 &&
      range(hips) >= 0.03
    )
      next = 'Squat';
    else if (
      share((r) => r.upright && r.handsBelowShoulder) >= 0.9 &&
      Math.min(...knees) >= 150 &&
      range(knees) <= 15 &&
      range(hips) <= 0.025 &&
      range(elbows) >= 40 &&
      Math.min(...elbows) < 100
    )
      next = 'Biceps curl';
    this.stable = next && next === this.candidate ? this.stable + 1 : next ? 1 : 0;
    this.candidate = next;
    return this.stable >= 3 ? next : null;
  }
}
