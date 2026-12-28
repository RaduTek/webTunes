// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { navigateList, revealItem } from './listNavigation';

const press = (key: string) => ({
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    preventDefault: vi.fn(),
});

/** A 200px tall viewport over 20px rows. */
function listAt(scrollTop: number, index: number) {
    const scroller = document.createElement('div');
    const item = document.createElement('div');
    scroller.scrollTop = scrollTop;
    Object.defineProperty(scroller, 'clientHeight', { value: 200 });
    scroller.getBoundingClientRect = () => ({ top: 0, height: 200 }) as DOMRect;
    item.getBoundingClientRect = () =>
        ({ top: index * 20 - scroller.scrollTop, height: 20 }) as DOMRect;
    return { scroller, item };
}

describe('revealItem', () => {
    it('keeps three items past the one near the bottom or top', () => {
        const below = listAt(0, 9);
        revealItem(below.scroller, below.item);
        expect(below.scroller.scrollTop).toBe(9 * 20 + 20 + 60 - 200);

        const above = listAt(400, 21);
        revealItem(above.scroller, above.item);
        expect(above.scroller.scrollTop).toBe(21 * 20 - 60);
    });

    it('leaves a comfortably visible item where it is', () => {
        const { scroller, item } = listAt(100, 10);
        revealItem(scroller, item);
        expect(scroller.scrollTop).toBe(100);
    });
});

describe('navigateList', () => {
    it('stops at both ends', () => {
        expect(navigateList(press('ArrowUp'), 0, 5)).toBe(0);
        expect(navigateList(press('ArrowDown'), 4, 5)).toBe(4);
        expect(navigateList(press('PageDown'), 1, 5, { pageSize: 10 })).toBe(4);
    });

    it('moves by rows and columns in a grid', () => {
        const grid = { columns: 3 };
        expect(navigateList(press('ArrowDown'), 1, 8, grid)).toBe(4);
        expect(navigateList(press('ArrowDown'), 5, 8, grid)).toBe(7);
        expect(navigateList(press('ArrowDown'), 6, 8, grid)).toBe(6);
        expect(navigateList(press('ArrowRight'), 2, 8, grid)).toBe(3);
    });

    it('ignores other keys', () => {
        expect(navigateList(press('ArrowLeft'), 2, 5)).toBeNull();
        expect(navigateList(press('a'), 2, 5)).toBeNull();
    });
});
