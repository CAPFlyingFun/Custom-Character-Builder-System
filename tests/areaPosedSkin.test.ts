import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { AREA_POSED_SKIN, domeFallen, nearestOnTriangle } from '../src/sarahlab/vulvaMesh';

// The skin round her opening, smooth as she is posed (vulvaMesh.ts `AREA_POSED_SKIN`): its two pure parts.
describe('the skin round her opening as she is posed', () => {
  const a = new THREE.Vector3(0, 0, 0), b = new THREE.Vector3(1, 0, 0), c = new THREE.Vector3(0, 1, 0), bc = [0, 0, 0];

  it('finds a point again on her skin: the nearest place of a triangle, and its shares of the corners', () => {
    // over the triangle: straight down onto it
    expect(nearestOnTriangle(new THREE.Vector3(0.25, 0.25, 0.3), a, b, c, bc)).toBeCloseTo(0.09, 9);
    expect(bc[0]).toBeCloseTo(0.5, 9); expect(bc[1]).toBeCloseTo(0.25, 9); expect(bc[2]).toBeCloseTo(0.25, 9);
    // past an edge: onto the edge
    expect(nearestOnTriangle(new THREE.Vector3(0.5, -0.2, 0), a, b, c, bc)).toBeCloseTo(0.04, 9);
    expect(bc[0]).toBeCloseTo(0.5, 9); expect(bc[1]).toBeCloseTo(0.5, 9); expect(bc[2]).toBeCloseTo(0, 9);
    // past the long edge: onto it
    expect(nearestOnTriangle(new THREE.Vector3(1, 1, 0), a, b, c, bc)).toBeCloseTo(0.5, 9);
    expect(bc[1]).toBeCloseTo(0.5, 9); expect(bc[2]).toBeCloseTo(0.5, 9);
    // past a corner: the corner
    expect(nearestOnTriangle(new THREE.Vector3(-1, -1, 0), a, b, c, bc)).toBeCloseTo(2, 9);
    expect(bc).toEqual([1, 0, 0]);
  });

  it('its dome falls away by her skin as well as by its plane: whichever is further', () => {
    const reach = 0.06;
    // near her rim in its plane, and near along her skin: all of it
    expect(domeFallen(0, 0.01, reach, 1)).toBeCloseTo(1 / 6, 9);
    // near her rim in its plane but far along her skin (a groin's crease turned up out of the plane): none of it
    expect(domeFallen(0.2, 0.08, reach, 1)).toBe(1);
    // the plane further: the plane
    expect(domeFallen(0.7, 0.01, reach, 1)).toBeCloseTo(0.7, 9);
    // the plane alone, as approved
    expect(domeFallen(0.2, 0.08, reach, 0)).toBeCloseTo(0.2, 9);
    // never under 0 or over 1
    expect(domeFallen(-0.5, 0, reach, 1)).toBe(0);
    expect(domeFallen(3, 0, reach, 1)).toBe(1);
  });

  it('is on, its ramp out of her rim in order', () => {
    expect(AREA_POSED_SKIN.on).toBe(true);
    expect(AREA_POSED_SKIN.domeSkin).toBeGreaterThan(0);
    expect(AREA_POSED_SKIN.from).toBeLessThan(AREA_POSED_SKIN.to);
    expect(AREA_POSED_SKIN.reach).toBeGreaterThan(AREA_POSED_SKIN.to);
  });
});
