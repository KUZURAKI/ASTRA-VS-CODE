import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";

export interface ReactBitsSceneProps extends InterfaceBackgroundRendererProps {
  id: "gradient-blinds" | "grainient" | "faulty-terminal";
}

export interface GrainSample {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  grow: number;
  done: boolean;
}

export interface GrainSpin {
  x: number;
  y: number;
  age: number;
  direction: number;
}

export const gradientBlinds = {
  angle: 20 * Math.PI / 180,
  colors: ["#ff9ffc", "#5227ff"],
  blindCount: 16,
  minimumWidth: 60,
  previewMinimumWidth: 22,
  noise: .3,
  spotlightRadius: .5,
  spotlightSoftness: 1,
  spotlightOpacity: 1,
  shine: .4,
  relief: .5,
  glow: .4,
  sway: .35,
};

export const grainient = {
  colors: ["#120f17", "#2a0f0a", "#9a3412", "#f97316", "#fed7aa"],
  stirLife: 1.3,
  twirlLife: 2.6,
  maxStirs: 24,
  maxTwirl: 4,
  angle: 55 * Math.PI / 180,
};

export const faultyTerminal = {
  tint: "#c1f6c6",
  clickSeconds: .7,
  cellSize: 14,
};

export const MAX_CLICKS = 4;
