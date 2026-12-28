import { describe, expect, it } from 'vitest';
import {
    COVERFLOW_ANGLE,
    COVERFLOW_DEPTH,
    COVERFLOW_SIDE_GAP,
    COVERFLOW_SPACING,
    computeCoverFlip,
    computeCoverPlacement,
    computeCoverZIndex,
    computeThumbOffset,
    computeThumbWidth,
    computeVisibleReach,
    stepEase,
} from './coverFlowMath';

describe('coverFlowMath', () => {
    it('places center cover flat at origin with full brightness', () => {
        const placement = computeCoverPlacement(0, 200, 6);
        expect(placement.x).toBe(0);
        expect(placement.translateZ).toBeCloseTo(0);
        expect(placement.rotateY).toBeCloseTo(0);
        expect(placement.brightness).toBe(1);
        expect(placement.transform).toContain('rotateY(0.00deg)');
    });

    it('rotates, recesses, and darkens side covers symmetrically toward the edge', () => {
        const right = computeCoverPlacement(1, 200, 6);
        const left = computeCoverPlacement(-1, 200, 6);

        expect(right.x).toBeCloseTo(COVERFLOW_SIDE_GAP * 200);
        expect(left.x).toBeCloseTo(-COVERFLOW_SIDE_GAP * 200);
        expect(right.rotateY).toBeCloseTo(-COVERFLOW_ANGLE);
        expect(left.rotateY).toBeCloseTo(COVERFLOW_ANGLE);
        expect(right.translateZ).toBeCloseTo(-COVERFLOW_DEPTH * 200);
        expect(left.translateZ).toBeCloseTo(-COVERFLOW_DEPTH * 200);

        const secondRight = computeCoverPlacement(2, 200, 6);
        const edgeRight = computeCoverPlacement(6, 200, 6);
        expect(secondRight.x - right.x).toBeCloseTo(COVERFLOW_SPACING * 200);
        expect(right.brightness).toBeLessThan(1);
        expect(secondRight.brightness).toBeLessThan(right.brightness);
        expect(edgeRight.brightness).toBeLessThanOrEqual(0.1);
        expect(left.brightness).toBe(right.brightness);
    });

    it('orders z-index so center is highest and sides recede outward', () => {
        const total = 7;
        const center = 3;
        const z = Array.from({ length: total }, (_, i) => computeCoverZIndex(i, center, total));

        expect(z[center]).toBeGreaterThan(z[center - 1]);
        expect(z[center]).toBeGreaterThan(z[center + 1]);
        expect(z[center - 1]).toBeGreaterThan(z[center - 2]);
        expect(z[center + 1]).toBeGreaterThan(z[center + 2]);
    });

    it('computes visible reach and scrollbar thumb geometry', () => {
        expect(computeVisibleReach(900, 200)).toBeGreaterThanOrEqual(8);
        expect(computeThumbWidth(500, 1)).toBe(496);
        expect(computeThumbWidth(500, 50)).toBeGreaterThanOrEqual(44);
        expect(computeThumbOffset(0, 5, 300)).toBe(0);
        expect(computeThumbOffset(5, 5, 300)).toBe(300);
        expect(computeThumbOffset(2.5, 5, 300)).toBe(150);
    });

    it('eases smoothly toward target and snaps immediately with reduced motion', () => {
        expect(stepEase(0, 4, 16, true)).toBe(4);
        const stepped = stepEase(0, 4, 16, false);
        expect(stepped).toBeGreaterThan(0);
        expect(stepped).toBeLessThan(4);
        expect(stepEase(3.999, 4, 16, false)).toBe(4);
    });

    it('shows the face of a flipping cover that points at the viewer', () => {
        expect(computeCoverFlip(0, 0)).toEqual({ ease: 0, angle: 0, showBack: false });
        expect(computeCoverFlip(0, 1)).toEqual({ ease: 1, angle: 180, showBack: true });
        expect(computeCoverFlip(0, 0.45).showBack).toBe(false);
        expect(computeCoverFlip(0, 0.55).showBack).toBe(true);
        // Slid aside, the cover's own rotation moves the edge-on point
        expect(computeCoverFlip(COVERFLOW_ANGLE, 0.45).showBack).toBe(true);
        expect(computeCoverFlip(-COVERFLOW_ANGLE, 0.55).showBack).toBe(false);
    });
});
