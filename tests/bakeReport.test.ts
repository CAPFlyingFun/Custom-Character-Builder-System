import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { BAKE_REPORT_FORMAT, clock, cleanPins, dataUrlBytes, packBakeReport, shotFile, slug, type BakeReport } from '../src/sarahlab/bakeReport';

const report: BakeReport = {
  builder: { version: '0.9.90', commit: 'abc1234', date: '2026-12-02', url: 'https://example.test/work/?bakeroom', preview: true },
  device: { userAgent: 'test', gpu: 'Apple GPU' },
  started: '2026-12-02T21:00:00.000Z',
  saved: '2026-12-02T21:05:07.123Z',
  checks: [{ name: 'Game files (9K)', started: '2026-12-02T21:00:01.000Z', ms: 4200, steps: [{ what: 'export', ms: 3100 }], readings: { tee: { offMm: { p50: 0, most: 0 } } } }],
  note: '  the skirt looks good  ',
  errors: [],
};

describe('the bake room\'s report', () => {
  it('names pictures by their order and label', () => {
    expect(slug('Files beside her · front')).toBe('files-beside-her-front');
    expect(slug('!!!')).toBe('picture');
    expect(shotFile(3, 'Walking 2 · side')).toBe('snapshots/03-walking-2-side.jpg');
  });

  it('keeps pins on the picture and numbers them in order', () => {
    expect(cleanPins([{ n: 7, x: -0.2, y: 0.5, note: ' seam ' }, { n: 2, x: 0.3, y: 1.4, note: '' }])).toEqual([
      { n: 1, x: 0, y: 0.5, note: 'seam' }, { n: 2, x: 0.3, y: 1, note: '' },
    ]);
  });

  it('zips the report, each picture and the files asked for, the report saying where each picture is', () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const shots = [
      { shot: { label: 'Files beside her · front', at: '2026-12-02T21:01:00.000Z', width: 860, height: 1478, pins: [{ n: 1, x: 0.4, y: 0.6, note: 'slit up the front' }], note: 'walk 2' }, jpeg },
      { shot: { label: 'Poses · squat', at: '2026-12-02T21:02:00.000Z', width: 860, height: 1478, pins: [], note: '' }, jpeg },
    ];
    const z = packBakeReport(report, shots, { 'female-base-model-8k.glb': Uint8Array.from([1, 2]), 'odd/name.glb': Uint8Array.from([3]) });
    expect(z.name).toBe('bake-report-20261202-210507Z.zip');
    const files = unzipSync(z.data);
    expect(Object.keys(files).sort()).toEqual(['files/female-base-model-8k.glb', 'files/odd_name.glb', 'report.json', 'snapshots/01-files-beside-her-front.jpg', 'snapshots/02-poses-squat.jpg']);
    expect(Array.from(files['snapshots/01-files-beside-her-front.jpg'])).toEqual(Array.from(jpeg));
    const json = JSON.parse(strFromU8(files['report.json']));
    expect(json.format).toBe(BAKE_REPORT_FORMAT);
    expect(json.version).toBe(1);
    expect(json.note).toBe('the skirt looks good');
    expect(json.shots.map((s: { file: string }) => s.file)).toEqual(['snapshots/01-files-beside-her-front.jpg', 'snapshots/02-poses-squat.jpg']);
    expect(json.shots[0].pins).toEqual([{ n: 1, x: 0.4, y: 0.6, note: 'slit up the front' }]);
    expect(json.files).toEqual(['files/female-base-model-8k.glb', 'files/odd_name.glb']);
    expect(json.checks[0].readings.tee.offMm.most).toBe(0);
    expect(json.builder.preview).toBe(true);
  });

  it('tells a check\'s time as a clock', () => {
    expect(clock(0)).toBe('0:00'); expect(clock(7_400)).toBe('0:07'); expect(clock(102_000)).toBe('1:42');
    expect(clock(3_725_000)).toBe('1:02:05'); expect(clock(-5)).toBe('0:00'); expect(clock(Number.NaN)).toBe('0:00');
  });

  it('reads a data URL\'s bytes, and refuses anything else', () => {
    expect(Array.from(dataUrlBytes(`data:image/jpeg;base64,${btoa('ÿØab')}`))).toEqual([0xff, 0xd8, 0x61, 0x62]);
    expect(() => dataUrlBytes('data:,')).toThrow();
  });
});
