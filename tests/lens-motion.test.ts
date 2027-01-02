import { describe, expect, it } from 'vitest';
import { atRest, lensMotion, lensShape } from '../src/lib/lens-motion';

describe('lensMotion', () => {
  const frames = lensMotion(atRest({ x: 0, w: 70 }), { x: 80, w: 100 });

  it('starts where the lens is and ends at rest on the new tab', () => {
    expect(frames[0]).toEqual(atRest({ x: 0, w: 70 }));
    expect(frames.at(-1)).toEqual(atRest({ x: 80, w: 100 }));
  });

  it('settles in under a second, with a small overshoot', () => {
    expect(frames.length).toBeLessThan(60);
    const furthest = Math.max(...frames.map((f) => f.x));
    expect(furthest).toBeGreaterThan(80);
    expect(furthest).toBeLessThan(90);
  });

  it('swells while it travels and stretches along the way', () => {
    const fastest = frames.reduce((a, b) => (Math.abs(b.v) > Math.abs(a.v) ? b : a));
    const { sx, sy } = lensShape(fastest);
    expect(sx).toBeGreaterThan(sy);
    expect(Math.max(...frames.map((f) => lensShape(f).sy))).toBeGreaterThan(1.1);
    expect(lensShape(frames.at(-1)!)).toEqual({ sx: 1, sy: 1 });
  });

  it('grows to the width of the tab it reaches', () => {
    const middle = frames[Math.floor(frames.length / 4)].w;
    expect(middle).toBeGreaterThan(70);
    expect(frames.every((f) => f.w < 105)).toBe(true);
  });

  it('carries its speed into a new target when interrupted', () => {
    const turned = lensMotion(frames[6], { x: 0, w: 70 });
    expect(turned[0]).toEqual(frames[6]);
    expect(turned[1].x).toBeGreaterThan(frames[6].x);
    expect(turned.at(-1)!.x).toBe(0);
  });
});
