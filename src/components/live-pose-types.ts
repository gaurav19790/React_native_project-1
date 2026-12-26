import type { FormSample, SupportedMovement } from '../lib/form-analysis';
export type LivePoseProps = {
  exercise: SupportedMovement;
  side: 'left' | 'right';
  active: boolean;
  counter?: number;
  compact?: boolean;
  automatic?: boolean;
  onActiveChange: (active: boolean) => void;
  onSample: (sample: FormSample) => void;
  onTrackingLost?: (message: string) => void;
  onUnavailable: (message: string) => void;
};
