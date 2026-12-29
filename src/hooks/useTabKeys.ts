import type { KeyboardEvent } from 'react';

/** Arrow, Home and End keys for a tab list, which select the tab they reach. */
export function useTabKeys(ids: string[], selectedId: string, onSelect: (id: string) => void) {
    return (event: KeyboardEvent<HTMLElement>) => {
        const index = ids.indexOf(selectedId);
        const next = {
            ArrowLeft: (index - 1 + ids.length) % ids.length,
            ArrowRight: (index + 1) % ids.length,
            Home: 0,
            End: ids.length - 1,
        }[event.key];
        if (next === undefined) {
            return;
        }
        event.preventDefault();
        onSelect(ids[next]);
        event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus();
    };
}
