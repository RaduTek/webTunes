import { useEffect, useState } from 'react';
import { useBusyCursor } from './useBusyCursor';

interface LoadResult<T> {
    load: (() => Promise<T>) | null;
    data: T | undefined;
    error: string | null;
}

/**
 * Runs `load` whenever its identity changes (memoize it), keeping the previous data while the
 * new data is on its way. Pass null when there is nothing to load.
 */
export function useLibraryLoad<T>(load: (() => Promise<T>) | null, errorMessage: string) {
    const [result, setResult] = useState<LoadResult<T>>({
        load: null,
        data: undefined,
        error: null,
    });
    // Derived, so that it is already true on the render that asks for something new
    const loading = load !== null && result.load !== load;
    useBusyCursor(loading);

    useEffect(() => {
        if (!load) {
            return;
        }
        let cancelled = false;
        load().then(
            (data) => {
                if (!cancelled) {
                    setResult({ load, data, error: null });
                }
            },
            (err: unknown) => {
                if (!cancelled) {
                    const error = err instanceof Error ? err.message : errorMessage;
                    setResult({ load, data: undefined, error });
                }
            },
        );
        return () => {
            cancelled = true;
        };
    }, [load, errorMessage]);

    return {
        data: load ? result.data : undefined,
        error: load && !loading ? result.error : null,
        loading,
    };
}
