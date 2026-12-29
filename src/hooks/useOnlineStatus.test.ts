import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useOnlineStatus } from './useOnlineStatus';

function setNavigatorOnline(value: boolean) {
    Object.defineProperty(window.navigator, 'onLine', {
        configurable: true,
        value,
    });
}

describe('useOnlineStatus', () => {
    afterEach(() => {
        setNavigatorOnline(true);
    });

    it('tracks online and offline window events', () => {
        setNavigatorOnline(true);
        const { result } = renderHook(() => useOnlineStatus());
        expect(result.current).toBe(true);

        act(() => {
            setNavigatorOnline(false);
            window.dispatchEvent(new Event('offline'));
        });
        expect(result.current).toBe(false);

        act(() => {
            setNavigatorOnline(true);
            window.dispatchEvent(new Event('online'));
        });
        expect(result.current).toBe(true);
    });
});
