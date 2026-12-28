import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 250;

/** The search query once typing has paused. Clearing it takes effect at once. */
export function useDebouncedSearch(query: string): string {
    const [debounced, setDebounced] = useState(query);

    useEffect(() => {
        if (!query) {
            setDebounced('');
            return;
        }
        const timer = window.setTimeout(() => setDebounced(query), DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [query]);

    return query ? debounced : '';
}
