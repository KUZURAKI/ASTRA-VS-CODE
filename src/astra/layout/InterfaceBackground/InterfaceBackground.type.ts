export const interfaceBackgroundIds = [
  "standard",
  "milky-way",
  "violet-ascii-wave",
  "bloom-field",
  "velvet-haze",
  "chrome-arcs",
  "flow-field",
  "dither",
  "gradient-ascii",
  "gradient-blinds",
  "grainient",
  "faulty-terminal",
  "anime-fire",
] as const;

export type InterfaceBackgroundId = (typeof interfaceBackgroundIds)[number];

export interface InterfaceBackgroundRendererProps {
  preview?: boolean;
  onReady?: () => void;
}

export interface InterfaceBackgroundSceneProps extends InterfaceBackgroundRendererProps {
  id: InterfaceBackgroundId;
  theme?: "light" | "dark";
}

export interface InterfaceBackgroundTransition {
  current: InterfaceBackgroundId;
  entering: InterfaceBackgroundId | null;
}
