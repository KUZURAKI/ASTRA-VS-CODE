import type { ReactNode } from "react";

export type MilkyWayProps = {
  preview?: boolean;
  fallback?: ReactNode;
  onReady?: () => void;
};

export type MilkyWaySceneProps = {
  preview: boolean;
  frameLoop: "always" | "demand" | "never";
  onReady?: () => void;
};

export const particleProps = {
  coreColor: "#f5f5ff",
  accentColor: "#ffe6ad",
  outerColor: "#e05c12",
  particleSize: 0.6,
  rotationSpeed: 0.35,
};
