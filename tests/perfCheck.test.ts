import { describe, expect, it } from 'vitest';
import { FrameTimes, gainOf, perfVerdict, readFrames, screenCap, type PerfReading } from '../src/sarahlab/perfCheck';

const steady = (ms: number, n: number, js = 3, draw = 1) => Array.from({ length: n }, () => ({ intervalMs: ms, jsMs: js, drawMs: draw, triangles: 150000, calls: 40 }));

describe('the PERFORMANCE check: frame times', () => {
  it('keeps the newest frames in its ring and reads them from a mark', () => {
    const t = new FrameTimes(8);
    for (let k = 0; k < 5; k++) t.push(16 + k, 1, 2, 3, 4);
    const mark = t.count;
    for (let k = 0; k < 6; k++) t.push(30 + k, 1, 2, 3, 4);
    expect(t.since(mark).map((f) => f.intervalMs)).toEqual([30, 31, 32, 33, 34, 35]);
    // (past the ring's size only the newest are left)
    expect(t.since(0).map((f) => f.intervalMs)).toEqual([19, 20, 30, 31, 32, 33, 34, 35]);
  });

  it('reads frames a second as frames over time, and the middle frame of each kind', () => {
    const r = readFrames([...steady(16.67, 50), ...steady(33.33, 10, 9, 2)]);
    expect(r.frames).toBe(60);
    expect(r.fps).toBeCloseTo(60 / ((50 * 16.67 + 10 * 33.33) / 1000), 0);
    expect(r.medianMs).toBeCloseTo(16.7, 1);
    expect(r.p90Ms).toBeCloseTo(33.3, 1);
    expect(r.jsMs).toBe(3);
    expect(readFrames([]).fps).toBe(0);
  });

  it('knows the screen\'s top speed from its fastest frames', () => {
    expect(screenCap([readFrames(steady(16.7, 60))])).toBe(60);
    expect(screenCap([readFrames(steady(33.4, 30))])).toBe(30);
    expect(screenCap([readFrames(steady(8.4, 120)), readFrames(steady(20, 50))])).toBe(120);
    expect(screenCap([])).toBeNull();
    // (a build machine's few frames, seconds apart, say nothing of the screen)
    expect(screenCap([readFrames(steady(5000, 3))])).toBeNull();
  });

  it('reads a try against her as she was before and after it', () => {
    const at = (fps: number) => readFrames(steady(1000 / fps, 200));
    const g = gainOf(at(30), at(24), at(26));
    expect(g.baseFps).toBeCloseTo(25, 0);
    expect(g.gainPct).toBe(20);
    expect(g.msSaved).toBeCloseTo(40 - 33.3, 0);
    expect(gainOf(at(30), readFrames([])).gainPct).toBe(0);
  });
});

describe('the PERFORMANCE check: its verdict', () => {
  const at = (fps: number, js = 3, draw = 1): PerfReading => readFrames(steady(1000 / fps, 200, js, draw));
  it('names what helps, what makes no difference, and what she costs', () => {
    const base = at(40);
    const lines = perfVerdict({
      cap: 60, standing: at(55), walking: base, drawsAFrame: 1,
      tries: [
        { id: 'sharp', label: 'Screen at 1×', gain: gainOf(at(52), base, base) },
        { id: 'shapes', label: 'Shapes locked in', gain: gainOf(at(44), base, base) },
        { id: 'hair', label: 'Hair off', gain: gainOf(at(40.4), base, base) },
        { id: 'sharp3', label: 'Screen at 3×', gain: gainOf(at(30), base, base) },
        { id: 'detail50', label: 'Detail 50%', gain: null, note: 'not run' },
        { id: 'her', label: 'Her hidden', gain: gainOf(at(60), base, base) },
      ],
    }).join('\n');
    expect(lines).toMatch(/Helps most: Screen at 1× \(\+30%\), Shapes locked in \(\+10%\)/);
    expect(lines).toMatch(/No difference: Hair off\./);
    expect(lines).toMatch(/Costs frames: Screen at 3× \(-25%\)/);
    expect(lines).toMatch(/With her hidden the room goes \+50%/);
    expect(lines).toMatch(/graphics chip/);
  });

  it('says when the processor is the limit, and when the screen is held to 30', () => {
    const slow = at(25, 22, 6);
    const lines = perfVerdict({ cap: 30, standing: slow, walking: slow, drawsAFrame: 1, tries: [] }).join('\n');
    expect(lines).toMatch(/Low Power Mode/);
    expect(lines).toMatch(/processor is the limit/);
    expect(lines).toMatch(/None of the tries bought frames/);
    const unread = perfVerdict({ cap: null, standing: slow, walking: slow, drawsAFrame: 1, tries: [] }).join('\n');
    expect(unread).toMatch(/too few frames to tell/);
    expect(unread).not.toMatch(/Low Power Mode/);
  });
});
