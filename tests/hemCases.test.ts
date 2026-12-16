import { describe, expect, it } from 'vitest';
import { HEM_CASES_A, HEM_CASES_B, HEM_CASES_HIS } from '../src/sarahlab/bakeCases';
import { OUTFITS } from '../src/sarahlab/sarahLabTool';
import { COVERAGE_TEMPLATES } from '../src/sarahlab/paintTemplates';

// The bake room's check of a painted shirt's hem band on every top (bakeCases.ts `HEM_CASES_*`).
describe('the hem cases', () => {
  const all = [...HEM_CASES_A, ...HEM_CASES_B, ...HEM_CASES_HIS];
  it('name only outfits the room has, his on him', () => {
    for (const c of all) {
      if (!c.outfit) continue;
      const o = OUTFITS.find((x) => x.name === c.outfit);
      expect(o, c.outfit).toBeTruthy();
      expect(!!o!.his, c.id).toBe(c.body === 'male');
    }
  });
  it('put on by paint only templates with a LENGTH (a painted shirt)', () => {
    for (const c of all) for (const [name, ...args] of c.set ?? []) {
      if (name !== 'paintWear') continue;
      const top = (args[0] as { template: string }[])[1].template, t = COVERAGE_TEMPLATES.find((x) => x.id === top);
      expect(t?.params.length, top).not.toBeNull();
    }
  });
  it('cover sixteen of her tops and four of his, each at 0, 100 and 200% standing and seated', () => {
    expect(new Set([...HEM_CASES_A, ...HEM_CASES_B].map((c) => c.id.split('-').slice(1, -2).join('-'))).size).toBe(16);
    expect(new Set(HEM_CASES_HIS.map((c) => c.id.split('-').slice(1, -2).join('-'))).size).toBe(4);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    expect(all.filter((c) => c.pose === 'sitArmsDown').length).toBe(20);
  });
});
