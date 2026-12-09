import type { InterfaceBackgroundId, InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";

export interface SceneFrame {
  width: number;
  height: number;
  dpr: number;
  time: number;
  step: number;
}

export type ScenePainter = (
  canvas: HTMLCanvasElement,
  preview: boolean,
  refresh: () => void,
) => {
  draw: (frame: SceneFrame) => boolean | void;
  dispose?: () => void;
  playback?: (playing: boolean) => void;
} | null;

export interface SceneCanvasProps extends InterfaceBackgroundRendererProps {
  painter: ScenePainter;
  palette: InterfaceBackgroundId;
}

export const SCENE_INTERACTIVE_CONTROL = "a, button, input, select, textarea, label, [role='button']";

export const flowTones = ["rgba(75, 87, 190, .32)", "rgba(120, 132, 248, .53)", "rgba(166, 173, 255, .76)"];
export const flowEddies = [[-.08, .42, .62], [.83, 1.04, -.77], [.64, .19, -.44]] as const;
