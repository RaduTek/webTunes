import { useCallback, useEffect, useState, type TransitionEvent } from 'react';

export type PanePhase = 'closed' | 'entering' | 'opening' | 'open' | 'closing';

export const PANE_TRANSITION_MS = 220;
const TRANSITION_FALLBACK_BUFFER_MS = 60;

export interface UseCollapsiblePaneOptions {
    /** CSS property whose `transitionend` marks completion (e.g. `'width'` or `'height'`). */
    propertyName?: string;
    /** Matches the CSS transition duration; used for the fallback timer if `transitionend` is skipped. */
    durationMs?: number;
}

export interface CollapsiblePaneState {
    /** Whether the pane's content should be rendered in the DOM. */
    mounted: boolean;
    /** Whether the pane is targeting its open size (true during `'opening'` and `'open'`). */
    expanded: boolean;
    /** Current lifecycle phase of the pane animation. */
    phase: PanePhase;
    /** Attach to the animated wrapper element to settle the pane as soon as its transition ends. */
    onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
}

function prefersReducedMotion(): boolean {
    return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
}

/**
 * Coordinates mounting, expanding/collapsing CSS transitions, and unmounting for
 * collapsible application panes without animating on initial mount.
 */
export function useCollapsiblePane(
    open: boolean,
    options: UseCollapsiblePaneOptions = {},
): CollapsiblePaneState {
    const { propertyName, durationMs = PANE_TRANSITION_MS } = options;

    const [prevOpen, setPrevOpen] = useState(open);
    const [phase, setPhase] = useState<PanePhase>(() => (open ? 'open' : 'closed'));

    if (open !== prevOpen) {
        setPrevOpen(open);
        if (prefersReducedMotion()) {
            setPhase(open ? 'open' : 'closed');
        } else if (open) {
            setPhase(phase === 'closing' ? 'opening' : 'entering');
        } else {
            setPhase(phase === 'entering' ? 'closed' : 'closing');
        }
    }

    useEffect(() => {
        if (phase === 'entering') {
            let raf2 = 0;
            const raf1 = window.requestAnimationFrame(() => {
                raf2 = window.requestAnimationFrame(() => {
                    setPhase('opening');
                });
            });
            return () => {
                window.cancelAnimationFrame(raf1);
                if (raf2) {
                    window.cancelAnimationFrame(raf2);
                }
            };
        }

        if (phase === 'opening' || phase === 'closing') {
            const target: PanePhase = phase === 'opening' ? 'open' : 'closed';
            const timer = window.setTimeout(() => {
                setPhase(target);
            }, durationMs + TRANSITION_FALLBACK_BUFFER_MS);
            return () => window.clearTimeout(timer);
        }

        return undefined;
    }, [phase, durationMs]);

    const onTransitionEnd = useCallback(
        (event: TransitionEvent<HTMLElement>) => {
            if (event.target !== event.currentTarget) {
                return;
            }
            if (propertyName && event.propertyName !== propertyName) {
                return;
            }
            setPhase((current) => {
                if (current === 'opening') {
                    return 'open';
                }
                if (current === 'closing') {
                    return 'closed';
                }
                return current;
            });
        },
        [propertyName],
    );

    return {
        mounted: phase !== 'closed',
        expanded: phase === 'opening' || phase === 'open',
        phase,
        onTransitionEnd,
    };
}
