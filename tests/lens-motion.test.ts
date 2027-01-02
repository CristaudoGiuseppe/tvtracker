import { describe, expect, it } from 'vitest';
import { AT_REST, lensMotion, lensShape } from '../src/lib/lens-motion';

describe('lensMotion', () => {
  const frames = lensMotion({ ...AT_REST, x: 0 }, 80);

  it('starts where the lens is and ends at rest on the new tab', () => {
    expect(frames[0]).toEqual({ ...AT_REST, x: 0 });
    expect(frames.at(-1)).toEqual({ ...AT_REST, x: 80 });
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

  it('carries its speed into a new target when interrupted', () => {
    const turned = lensMotion(frames[6], 0);
    expect(turned[0]).toEqual(frames[6]);
    expect(turned[1].x).toBeGreaterThan(frames[6].x);
    expect(turned.at(-1)!.x).toBe(0);
  });
});
