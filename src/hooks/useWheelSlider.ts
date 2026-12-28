import { useCallback, useEffect, useRef } from 'react';

interface UseWheelSliderOptions {
    value: number;
    min: number;
    max: number;
    /** Value change per 100px of wheel/swipe delta */
    stepPer100Px: number;
    disabled?: boolean;
    onChange: (nextValue: number) => void;
}

export function computeWheelSliderDelta(
    deltaX: number,
    deltaY: number,
    deltaMode: number,
    stepPer100Px: number,
): number {
    const modeScale = deltaMode === 1 ? 16 : deltaMode === 2 ? 120 : 1;
    const normX = deltaX * modeScale;
    const normY = deltaY * modeScale;

    // Horizontal 2-finger swipe takes precedence when dominant; otherwise vertical mouse wheel.
    // On natural-scrolling touchpads, swiping right emits negative deltaX (just as scrolling up
    // emits negative deltaY), so both axes negate delta to match finger/wheel direction.
    const rawDelta = Math.abs(normX) > Math.abs(normY) ? -normX : -normY;
    if (rawDelta === 0) {
        return 0;
    }

    const clampedPx = Math.max(-240, Math.min(240, rawDelta));
    return (clampedPx / 100) * stepPer100Px;
}

export function useWheelSlider(options: UseWheelSliderOptions): (node: HTMLElement | null) => void {
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const cleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            cleanupRef.current?.();
            cleanupRef.current = null;
        };
    }, []);

    return useCallback((node: HTMLElement | null) => {
        cleanupRef.current?.();
        cleanupRef.current = null;

        if (!node) {
            return;
        }

        const handleWheel = (event: WheelEvent) => {
            const current = optionsRef.current;
            if (current.disabled || current.max <= current.min) {
                return;
            }

            const delta = computeWheelSliderDelta(
                event.deltaX,
                event.deltaY,
                event.deltaMode,
                current.stepPer100Px,
            );
            if (delta === 0) {
                return;
            }

            event.preventDefault();
            const next = Math.max(current.min, Math.min(current.max, current.value + delta));
            if (next !== current.value) {
                current.onChange(next);
            }
        };

        node.addEventListener('wheel', handleWheel, { passive: false });
        cleanupRef.current = () => {
            node.removeEventListener('wheel', handleWheel);
        };
    }, []);
}
