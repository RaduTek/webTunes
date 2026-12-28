import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    computeWheelSliderDelta,
    dampTouchpadDelta,
    isMouseWheelNotch,
    SLIDER_IDLE_COMMIT_MS,
    useWheelSlider,
} from './useWheelSlider';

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

describe('dampTouchpadDelta', () => {
    it('keeps direction and damps fast swipes more than slow ones', () => {
        expect(dampTouchpadDelta(0)).toBe(0);
        expect(dampTouchpadDelta(-60)).toBeCloseTo(-5.76);
        expect(dampTouchpadDelta(60)).toBeCloseTo(5.76);
        expect(dampTouchpadDelta(6) / 6).toBeGreaterThan(dampTouchpadDelta(120) / 120);
        expect(dampTouchpadDelta(240)).toBeGreaterThan(dampTouchpadDelta(120));
    });
});

describe('isMouseWheelNotch', () => {
    it('separates mouse wheels from touchpads', () => {
        const base = { deltaX: 0, deltaMode: 0 };
        expect(isMouseWheelNotch({ ...base, deltaY: 3, deltaMode: 1 })).toBe(true);
        expect(isMouseWheelNotch({ ...base, deltaY: 120, wheelDeltaY: -120 })).toBe(true);
        expect(isMouseWheelNotch({ ...base, deltaY: 7, wheelDeltaY: -21 })).toBe(false);
        expect(isMouseWheelNotch({ ...base, deltaY: 40, wheelDeltaY: -120 })).toBe(false);
    });
});

describe('useWheelSlider', () => {
    const onPreview = vi.fn();
    const onCommit = vi.fn();

    function Slider({ value = 50, resetKey = 'a' }: { value?: number; resetKey?: string }) {
        const slider = useWheelSlider({
            value,
            min: 0,
            max: 100,
            stepPer100Px: 5,
            resetKey,
            onPreview,
            onCommit,
        });
        return (
            <div ref={slider.wrapRef}>
                <input type="range" value={slider.value} {...slider.inputProps} />
            </div>
        );
    }

    const thumb = () => screen.getByRole<HTMLInputElement>('slider');
    // jsdom has no layout, so the slider's width has to be faked.
    const setWidth = (width: number) =>
        Object.defineProperty(thumb().parentElement, 'clientWidth', { value: width });
    const idle = () => act(() => vi.advanceTimersByTime(SLIDER_IDLE_COMMIT_MS));

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
    });
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('accumulates wheel events between renders and commits once when idle', () => {
        render(<Slider />);
        setWidth(96);
        act(() => {
            for (let i = 0; i < 4; i++) {
                thumb().dispatchEvent(
                    new WheelEvent('wheel', { deltaX: -60, bubbles: true, cancelable: true }),
                );
            }
        });
        // Each 60px event moves the thumb 5.76px, i.e. 6% of the 96px slider.
        expect(thumb().value).toBe('74');
        expect(onPreview).toHaveBeenCalledTimes(4);
        expect(onCommit).not.toHaveBeenCalled();
        idle();
        expect(onCommit.mock.calls).toHaveLength(1);
        expect(onCommit.mock.calls[0][0]).toBeCloseTo(74);
    });

    it('needs a proportionally longer swipe on a wider slider', () => {
        render(<Slider />);
        setWidth(384);
        fireEvent.wheel(thumb(), { deltaX: -60 });
        idle();
        expect(onCommit.mock.calls[0][0]).toBeCloseTo(51.5);
    });

    it('commits a drag only on release and ignores external updates meanwhile', () => {
        const { rerender } = render(<Slider />);
        // jsdom has no PointerEvent, so fireEvent.pointerDown would drop `button`.
        fireEvent(thumb(), new MouseEvent('pointerdown', { button: 0, bubbles: true }));
        fireEvent.change(thumb(), { target: { value: '80' } });
        rerender(<Slider value={51} />);
        idle();
        expect(thumb().value).toBe('80');
        expect(onCommit).not.toHaveBeenCalled();
        fireEvent.pointerUp(window);
        expect(onCommit.mock.calls).toEqual([[80]]);
        expect(thumb().value).toBe('51');
    });

    it('discards the gesture when resetKey changes', () => {
        const { rerender } = render(<Slider />);
        fireEvent.wheel(thumb(), { deltaX: -20 });
        rerender(<Slider resetKey="b" />);
        idle();
        expect(onCommit).not.toHaveBeenCalled();
        expect(thumb().value).toBe('50');
    });
});
