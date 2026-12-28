import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTypeAhead, TYPE_AHEAD_RESET_MS } from './typeAhead';

const NAMES = ['Abba', 'Björk', 'The Band', 'The Who'];

function key(value: string, modifiers: { ctrlKey?: boolean } = {}) {
    return {
        key: value,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        ...modifiers,
    };
}

describe('createTypeAhead', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    const type = (typeAhead: ReturnType<typeof createTypeAhead>, text: string) =>
        [...text].map((char) => typeAhead(key(char), () => NAMES)).at(-1);

    it('adds up keys typed in quick succession, spaces and capitals included', () => {
        const typeAhead = createTypeAhead();
        expect(type(typeAhead, 'the ')).toBe(2);
        expect(typeAhead(key('Shift'), () => NAMES)).toBeNull();
        expect(type(typeAhead, 'W')).toBe(3);
    });

    it('starts over after a pause', () => {
        const typeAhead = createTypeAhead();
        expect(type(typeAhead, 't')).toBe(2);
        vi.advanceTimersByTime(TYPE_AHEAD_RESET_MS + 1);
        expect(type(typeAhead, 'b')).toBe(1);
    });

    it('ignores accents and reports a query without a match', () => {
        const typeAhead = createTypeAhead();
        expect(type(typeAhead, 'bjo')).toBe(1);
        expect(type(typeAhead, 'x')).toBe(-1);
    });

    it('leaves shortcuts and a leading space alone', () => {
        const typeAhead = createTypeAhead();
        for (const event of [key(' '), key('a', { ctrlKey: true }), key('ArrowDown')]) {
            expect(typeAhead(event, () => NAMES)).toBeNull();
            expect(event.preventDefault).not.toHaveBeenCalled();
        }
    });
});
