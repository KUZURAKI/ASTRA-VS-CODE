import { velvetAxes as axes, rippleCount } from "./VelvetHaze.type";
import type { VelvetHazeFrame, VelvetPoint } from "./VelvetHaze.type";

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const driftPosition = (time: number): VelvetPoint => [
  clamp(0.42 + 0.22 * Math.sin(time * 0.19) + 0.08 * Math.sin(time * 0.071 + 1.3), 0.08, 0.92),
  clamp(0.38 + 0.16 * Math.cos(time * 0.15) + 0.06 * Math.cos(time * 0.047 + 4.2), 0.08, 0.92),
];

export const tickVelvetLight = (
  frame: VelvetHazeFrame,
  step: number,
  activePointer: VelvetPoint | null,
) => {
  const target = activePointer ?? driftPosition(frame.time);
  const follow = 1 - Math.exp(-step * (activePointer ? 6 : 1.2));

  const smearFollow = 1 - Math.exp(-step * 5);

  for (const axis of axes) {
    const distance = (target[axis] - frame.lamp[axis]) * follow;
    const velocity = step ? clamp(distance / step, -3, 3) : 0;
    frame.lamp[axis] += distance;
    frame.smear[axis] += (velocity * 0.06 - frame.smear[axis]) * smearFollow;
  }

  const strength = activePointer ? 1 : 0.5;
  frame.lampStrength += (strength - frame.lampStrength) * (1 - Math.exp(-step * 3));
};

export const createVelvetFrame = (reducedMotion: boolean): VelvetHazeFrame => ({
  dpr: 1,
  time: reducedMotion ? 9 : 0,
  lamp: [0.5, 0.4],
  lampStrength: 0,
  smear: [0, 0],
  ripples: new Float32Array(rippleCount * 4),
});
