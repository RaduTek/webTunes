import { describe, expect, it } from 'vitest';
import { computeWheelSliderDelta } from './useWheelSlider';

describe('computeWheelSliderDelta', () => {
    it('increases value on mouse wheel up and decreases on wheel down', () => {
        expect(computeWheelSliderDelta(0, -100, 0, 0.05)).toBeCloseTo(0.05);
        expect(computeWheelSliderDelta(0, 100, 0, 0.05)).toBeCloseTo(-0.05);
    });

    it('uses horizontal delta when 2-finger horizontal swipe is dominant', () => {
        expect(computeWheelSliderDelta(-50, 5, 0, 0.05)).toBeCloseTo(0.025);
        expect(computeWheelSliderDelta(50, 5, 0, 0.05)).toBeCloseTo(-0.025);
    });

    it('normalizes line-mode wheel events and clamps extreme spikes', () => {
        expect(computeWheelSliderDelta(0, -3, 1, 0.05)).toBeCloseTo(0.024);
        expect(computeWheelSliderDelta(-1000, 0, 0, 0.05)).toBeCloseTo(0.12);
    });
});
