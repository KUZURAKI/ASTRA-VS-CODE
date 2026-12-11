import { trackScenePointer } from "../SceneCanvas/SceneCanvas.input.logic";
import { grainient, type GrainSample, type GrainSpin } from "./ReactBitsScene.type";

const { stirLife, twirlLife, maxStirs, maxTwirl } = grainient;

export const createGrainientInput = (canvas: HTMLCanvasElement, preview: boolean) => {
  const stirs = new Float32Array(maxStirs * 4);
  const weights = new Float32Array(maxStirs);
  const twirls = new Float32Array(maxTwirl * 4);
  const trail: GrainSample[] = [];
  const spins: GrainSpin[] = [];
  let aspect = 1;
  let x = .5;
  let y = .5;
  let vx = 0;
  let inside = false;

  const input = trackScenePointer(canvas, preview, (px, py) => {
    spins.unshift({ x: (px - .5) * aspect, y: py - .5, age: 0, direction: vx < 0 ? 1 : -1 });
    if (spins.length > maxTwirl) spins.pop();
  });

  const update = (dt: number, ratio: number) => {
    aspect = ratio;
    if (!dt) return;
    const { pointer } = input;
    if (!inside || !pointer.inside) {
      x = pointer.x;
      y = pointer.y;
    }
    inside = pointer.inside;
    const follow = 1 - Math.exp(-dt / .06);
    const dx = (pointer.x - x) * follow;
    const dy = (pointer.y - y) * follow;
    x += dx;
    y += dy;
    vx = dx * aspect / dt;
    const vy = dy / dt;
    const head = trail[0];

    for (const sample of trail) if (sample.done) sample.age += dt;
    if (inside && Math.hypot(vx, vy) > .02) {
      if (!head || head.done) {
        trail.unshift({ x: 0, y: 0, vx: 0, vy: 0, age: 0, grow: 0, done: false });
        if (trail.length > maxStirs) trail.pop();
      }
      const sample = trail[0];
      sample.grow = Math.min(1, sample.grow + dt / .06);
      sample.done = sample.grow >= 1;
      sample.x = (x - .5) * aspect;
      sample.y = y - .5;
      sample.vx = vx;
      sample.vy = vy;
    } else if (head) {
      head.done = true;
    }

    while (trail.length && trail[trail.length - 1].age > stirLife) trail.pop();
    trail.forEach((sample, index) => {
      const fade = 1 - sample.age / stirLife;
      const cap = Math.min(1, 2.2 / Math.max(Math.hypot(sample.vx, sample.vy), .001));
      stirs.set([sample.x, sample.y, sample.vx * cap, sample.vy * cap], index * 4);
      weights[index] = fade * fade * sample.grow * .05;
    });

    for (const spin of spins) spin.age += dt;
    while (spins.length && spins[spins.length - 1].age > twirlLife) spins.pop();
    spins.forEach((spin, index) => {
      const envelope = Math.min(1, spin.age / .18) * (1 - spin.age / twirlLife) ** 2;
      twirls.set([spin.x, spin.y, spin.direction * 2.4 * envelope, .16 + .1 * Math.min(1, spin.age / .5)], index * 4);
    });
  };

  const playback = (playing: boolean) => {
    input.playback(playing);
    if (!playing) {
      trail.length = 0;
      spins.length = 0;
    }
  };

  return {
    stirs,
    weights,
    twirls,
    get stirCount() { return trail.length; },
    get twirlCount() { return spins.length; },
    update,
    playback,
  };
};
