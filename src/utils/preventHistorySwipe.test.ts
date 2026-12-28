import { afterEach, describe, expect, it } from 'vitest';
import { preventHistorySwipe } from './preventHistorySwipe';

function swipe(target: Element, deltaX: number, deltaY = 0) {
    const event = new WheelEvent('wheel', { deltaX, deltaY, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

describe('preventHistorySwipe', () => {
    let remove: () => void;

    afterEach(() => {
        remove();
        document.body.replaceChildren();
    });

    it('cancels horizontal swipes that nothing can scroll with', () => {
        remove = preventHistorySwipe();

        expect(swipe(document.body, -20)).toBe(true);
        expect(swipe(document.body, 2, 20)).toBe(false);
    });

    it('leaves a horizontal scroller alone until it reaches its edge', () => {
        remove = preventHistorySwipe();
        const scroller = document.body.appendChild(document.createElement('div'));
        scroller.style.overflowX = 'auto';
        Object.defineProperties(scroller, {
            scrollWidth: { value: 300 },
            clientWidth: { value: 100 },
        });

        expect(swipe(scroller, 20)).toBe(false);
        expect(swipe(scroller, -20)).toBe(true);

        scroller.scrollLeft = 200;
        expect(swipe(scroller, 20)).toBe(true);
        expect(swipe(scroller, -20)).toBe(false);
    });
});
