import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PANE_TRANSITION_MS, useCollapsiblePane } from './useCollapsiblePane';

function TestPane({ open, propertyName }: { open: boolean; propertyName?: string }) {
    const pane = useCollapsiblePane(open, { propertyName });
    if (!pane.mounted) {
        return <div data-testid="closed">closed</div>;
    }
    return (
        <div
            data-testid="pane"
            data-phase={pane.phase}
            data-expanded={String(pane.expanded)}
            onTransitionEnd={pane.onTransitionEnd}
        >
            <div data-testid="child">content</div>
        </div>
    );
}

describe('useCollapsiblePane', () => {
    let rafQueue: FrameRequestCallback[];
    let nextRafId: number;

    beforeEach(() => {
        vi.useFakeTimers();
        rafQueue = [];
        nextRafId = 1;
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
            rafQueue.push(cb);
            return nextRafId++;
        });
        vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    const flushRaf = () => {
        const queued = rafQueue.splice(0);
        for (const cb of queued) {
            cb(performance.now());
        }
    };

    const dispatchTransitionEnd = (target: Element, propertyName: string) => {
        const event = new Event('transitionend', { bubbles: true });
        Object.defineProperty(event, 'propertyName', { value: propertyName });
        fireEvent(target, event);
    };

    it('starts unmounted when initially closed and open immediately when initially open', () => {
        render(<TestPane open={false} />);
        expect(screen.getByTestId('closed')).toBeTruthy();

        cleanup();
        const { rerender } = render(<TestPane open={true} />);
        const pane = screen.getByTestId('pane');
        expect(pane.getAttribute('data-phase')).toBe('open');
        expect(pane.getAttribute('data-expanded')).toBe('true');
        rerender(<TestPane open={true} />);
        expect(pane.getAttribute('data-phase')).toBe('open');
    });

    it('animates open via entering -> opening -> open and settles on transitionend', () => {
        const { rerender } = render(<TestPane open={false} propertyName="width" />);
        rerender(<TestPane open={true} propertyName="width" />);

        const pane = screen.getByTestId('pane');
        expect(pane.getAttribute('data-phase')).toBe('entering');
        expect(pane.getAttribute('data-expanded')).toBe('false');

        act(() => {
            flushRaf();
            flushRaf();
        });
        expect(pane.getAttribute('data-phase')).toBe('opening');
        expect(pane.getAttribute('data-expanded')).toBe('true');

        // Bubbled child transitionend or mismatched property should be ignored
        dispatchTransitionEnd(screen.getByTestId('child'), 'width');
        dispatchTransitionEnd(pane, 'opacity');
        expect(pane.getAttribute('data-phase')).toBe('opening');

        dispatchTransitionEnd(pane, 'width');
        expect(pane.getAttribute('data-phase')).toBe('open');
    });

    it('animates closed and unmounts on transitionend or fallback timer', () => {
        const { rerender } = render(<TestPane open={true} propertyName="height" />);
        rerender(<TestPane open={false} propertyName="height" />);

        const pane = screen.getByTestId('pane');
        expect(pane.getAttribute('data-phase')).toBe('closing');
        expect(pane.getAttribute('data-expanded')).toBe('false');

        act(() => {
            vi.advanceTimersByTime(PANE_TRANSITION_MS + 60);
        });
        expect(screen.getByTestId('closed')).toBeTruthy();
    });

    it('reverses smoothly when reopened mid-close', () => {
        const { rerender } = render(<TestPane open={true} />);
        rerender(<TestPane open={false} />);
        expect(screen.getByTestId('pane').getAttribute('data-phase')).toBe('closing');

        rerender(<TestPane open={true} />);
        const pane = screen.getByTestId('pane');
        expect(pane.getAttribute('data-phase')).toBe('opening');
        expect(pane.getAttribute('data-expanded')).toBe('true');
    });

    it('skips animation when prefers-reduced-motion is enabled', () => {
        vi.spyOn(window, 'matchMedia').mockImplementation(
            (query) =>
                ({
                    matches: query === '(prefers-reduced-motion: reduce)',
                    media: query,
                }) as MediaQueryList,
        );

        const { rerender } = render(<TestPane open={false} />);
        rerender(<TestPane open={true} />);
        expect(screen.getByTestId('pane').getAttribute('data-phase')).toBe('open');

        rerender(<TestPane open={false} />);
        expect(screen.getByTestId('closed')).toBeTruthy();
    });
});
