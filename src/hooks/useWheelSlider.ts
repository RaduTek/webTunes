import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type PointerEvent as ReactPointerEvent,
} from 'react';

/** How long the thumb must rest after wheel/keyboard input before its value is committed. */
export const SLIDER_IDLE_COMMIT_MS = 160;

/** Thumb travel in px per px of slow touchpad movement, at any slider width. */
const TOUCHPAD_GAIN = 0.192;

/** Per-event delta at which touchpad movement is halved. Lower flattens fast swipes more. */
const TOUCHPAD_DAMPING_PX = 60;

interface UseWheelSliderOptions {
    value: number;
    min: number;
    max: number;
    /** Value change per 100px of mouse wheel delta. Touchpad swipes move the thumb by pixels instead. */
    stepPer100Px: number;
    disabled?: boolean;
    /** An in-progress gesture is discarded when this changes (e.g. the track was switched). */
    resetKey?: string | number;
    /** Called for every movement of the thumb. Keep it cheap. */
    onPreview?: (nextValue: number) => void;
    /** Called once the thumb has finished moving. */
    onCommit: (nextValue: number) => void;
}

interface WheelSlider {
    /** Value to render: the in-progress thumb position, or the external value when idle. */
    value: number;
    wrapRef: (node: HTMLElement | null) => (() => void) | undefined;
    inputProps: {
        onChange: (event: ChangeEvent<HTMLInputElement>) => void;
        onPointerDown: (event: ReactPointerEvent<HTMLInputElement>) => void;
    };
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

/** Scales a touchpad delta down, countering the OS acceleration that inflates fast swipes. */
export function dampTouchpadDelta(deltaPx: number): number {
    return (deltaPx * TOUCHPAD_GAIN) / (1 + Math.abs(deltaPx) / TOUCHPAD_DAMPING_PX);
}

/**
 * Distinguishes notched mouse wheels from touchpads. Notches report line/page deltas, or a legacy
 * wheelDelta in multiples of 120; touchpads report pixels with wheelDelta fixed at 3x the delta.
 */
export function isMouseWheelNotch(event: {
    deltaX: number;
    deltaY: number;
    deltaMode: number;
    wheelDeltaY?: number;
}): boolean {
    // deltaMode must be read first: Firefox only reports line deltas to pages that check it.
    if (event.deltaMode !== 0) {
        return true;
    }
    const legacyDelta = Math.abs(event.wheelDeltaY ?? 0);
    return (
        event.deltaX === 0 &&
        legacyDelta >= 120 &&
        legacyDelta % 120 === 0 &&
        legacyDelta !== Math.abs(event.deltaY) * 3
    );
}

/**
 * Drives a range slider from wheel, touchpad, pointer and keyboard input. The moving thumb lives
 * in local state, so gestures don't re-render the app or fight with external value updates.
 */
export function useWheelSlider(options: UseWheelSliderOptions): WheelSlider {
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const [draft, setDraft] = useState<number | null>(null);
    // Mirrors `draft` synchronously: several events can arrive before React re-renders.
    const draftRef = useRef<number | null>(null);
    const idleTimerRef = useRef<number | undefined>(undefined);
    const releasePointerRef = useRef<(() => void) | null>(null);

    const cancel = useCallback(() => {
        window.clearTimeout(idleTimerRef.current);
        releasePointerRef.current?.();
        draftRef.current = null;
        setDraft(null);
    }, []);

    const commit = useCallback(() => {
        const finalValue = draftRef.current;
        cancel();
        if (finalValue !== null && !optionsRef.current.disabled) {
            optionsRef.current.onCommit(finalValue);
        }
    }, [cancel]);

    const moveTo = useCallback(
        (next: number) => {
            if (next !== draftRef.current) {
                draftRef.current = next;
                setDraft(next);
                optionsRef.current.onPreview?.(next);
            }
            window.clearTimeout(idleTimerRef.current);
            // While dragging, releasing the pointer commits instead.
            if (!releasePointerRef.current) {
                idleTimerRef.current = window.setTimeout(commit, SLIDER_IDLE_COMMIT_MS);
            }
        },
        [commit],
    );

    useEffect(() => cancel, [cancel, options.resetKey]);

    const wrapRef = useCallback(
        (node: HTMLElement | null) => {
            if (!node) {
                return undefined;
            }

            // Cache width via ResizeObserver so wheel events don't force synchronous layout.
            let width = node.clientWidth;
            const observer =
                typeof ResizeObserver !== 'undefined'
                    ? new ResizeObserver((entries) => {
                          width = entries[0]?.contentRect.width ?? node.clientWidth;
                      })
                    : null;
            observer?.observe(node);

            const handleWheel = (event: WheelEvent) => {
                const { disabled, min, max, value, stepPer100Px } = optionsRef.current;
                if (disabled || max <= min) {
                    return;
                }

                const isNotch = isMouseWheelNotch(event);
                const trackWidth = width > 0 ? width : node.clientWidth;
                const step = isNotch ? stepPer100Px : ((max - min) * 100) / trackWidth;
                const delta = computeWheelSliderDelta(
                    isNotch ? event.deltaX : dampTouchpadDelta(event.deltaX),
                    isNotch ? event.deltaY : dampTouchpadDelta(event.deltaY),
                    event.deltaMode,
                    step,
                );
                if (delta === 0) {
                    return;
                }

                event.preventDefault();
                if (releasePointerRef.current) {
                    return;
                }
                const current = draftRef.current ?? value;
                const next = Math.max(min, Math.min(max, current + delta));
                if (draftRef.current !== null || next !== current) {
                    moveTo(next);
                }
            };

            node.addEventListener('wheel', handleWheel, { passive: false });
            return () => {
                observer?.disconnect();
                node.removeEventListener('wheel', handleWheel);
            };
        },
        [moveTo],
    );

    const onChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => moveTo(Number(event.target.value)),
        [moveTo],
    );

    const onPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLInputElement>) => {
            if (event.button !== 0 || optionsRef.current.disabled) {
                return;
            }
            window.clearTimeout(idleTimerRef.current);
            releasePointerRef.current?.();

            // Listen on window: the pointer is often released outside the slider.
            window.addEventListener('pointerup', commit);
            window.addEventListener('pointercancel', commit);
            releasePointerRef.current = () => {
                window.removeEventListener('pointerup', commit);
                window.removeEventListener('pointercancel', commit);
                releasePointerRef.current = null;
            };
        },
        [commit],
    );

    return { value: draft ?? options.value, wrapRef, inputProps: { onChange, onPointerDown } };
}
