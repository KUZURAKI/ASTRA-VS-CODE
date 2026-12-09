export const MAX_COLORS = 8;
export const MAX_CLICKS = 4;
export const MAX_TRAIL = 24;
export const CLICK_LIFE = 1.2;
export const TRAIL_LIFE = 0.7;
export const TRAIL_STEP = 0.015;
export const ATLAS_CELL_W = 60;
export const ATLAS_CELL_H = 100;
export const ATLAS_COLUMNS = 16;
export const FONT_SCALE = 0.78;
export const DEFAULT_COLORS = ['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8'];
export const DEFAULT_CHARACTERS = ' =+xX0S8#@';
export const DEFAULT_FONT = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export const gradientASCIIDefaults = {
  colors: DEFAULT_COLORS,
  shape: 0,
  characters: DEFAULT_CHARACTERS,
  density: 0.8,
  glyphOpacity: 0.85,
  glow: 0.2,
  depthOfField: 0,
  flicker: 0.2,
  softness: 0.5,
  scale: 1,
  flow: 0.5,
  speed: 1,
  gradientOpacity: 0.9,
  grain: 0.08,
  variation: 0,
  scrambleRadius: 0.1,
  clickEffect: 1,
  lightMode: false,
  fontFamily: DEFAULT_FONT,
};

export interface GradientASCIIFrame {
  time: number;
  glyphTime: number;
  frameSeed: number;
  reducedMotion: boolean;
}

export type Program = { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation | null> };

export interface Target {
  textures: (WebGLTexture | null)[];
  framebuffer: WebGLFramebuffer | null;
  width: number;
  height: number;
}

export interface Atlas {
  texture: WebGLTexture | null;
  count: number;
  grid: number[];
}

export interface Point {
  x: number;
  y: number;
  age: number;
}
