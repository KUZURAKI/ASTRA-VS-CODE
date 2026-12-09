export type VelvetPoint = [number, number];

export interface VelvetHazeFrame {
  dpr: number;
  time: number;
  lamp: VelvetPoint;
  lampStrength: number;
  smear: VelvetPoint;
  ripples: Float32Array;
}

export const rippleCount = 4;
export const velvetAxes = [0, 1] as const;
export const velvetPointerTimeout = 5000;
