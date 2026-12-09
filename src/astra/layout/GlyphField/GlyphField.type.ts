export interface GlyphFieldProps {
  onReady?: () => void;
}

export interface GlyphCell {
  char: string;
  phase: number;
  speed: number;
  heat: number;
  offsetX: number;
  offsetY: number;
}

export interface GlyphRipple {
  x: number;
  y: number;
  startedAt: number;
}

export interface GlyphPointer {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  presence: number;
  isInside: boolean;
}

export const GLYPHS = "0123456789ABCDEFHKMNXZ<>/{}[]=+*#%&$@?";
export const CELL_SIZE = 18;
export const FONT_SIZE = 12;
export const GLYPH_FONT = `${FONT_SIZE}px ui-monospace, SFMono-Regular, Menlo, monospace`;
export const DRIFT_SPEED = 0.012;
export const POINTER_RADIUS = 150;
export const POINTER_PUSH = 9;
export const RIPPLE_SPEED = 0.55;
export const RIPPLE_WIDTH = 70;
export const RIPPLE_LIFETIME = 1600;
export const BASE_ALPHA = 0.04;
export const WAVE_ALPHA = 0.1;
export const POINTER_ALPHA = 0.2;
export const RIPPLE_ALPHA = 0.22;
export const MUTATION_RATE = 0.004;
export const LIGHT_CONTRAST = 1.6;
export const THEME_SETTLE_DELAY = 800;

export const randomGlyph = () =>
  GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
