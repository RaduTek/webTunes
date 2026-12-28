/** A pause longer than this starts a new query. */
export const TYPE_AHEAD_RESET_MS = 1000;

interface TypedKeyEvent {
    key: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    preventDefault: () => void;
    stopPropagation: () => void;
}

/** Ignores case and accents, so that "bjo" finds "Björk". */
function fold(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Jumping to a list item by typing its name. Keys pressed in quick succession add up to one query.
 * The returned function takes a key press and the text of each item, in the order shown. It gives
 * the index of the first item starting with the query, -1 if there is none, or null if the key
 * isn't for typing.
 */
export function createTypeAhead() {
    let query = '';
    let typedAt = 0;

    return (event: TypedKeyEvent, texts: () => string[]): number | null => {
        if (Date.now() - typedAt > TYPE_AHEAD_RESET_MS) {
            query = '';
        }
        // Shift on its way to a capital letter doesn't end the query
        if (event.key === 'Shift') {
            return null;
        }
        const typed = event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey;
        // A space can't start a query, as it plays and pauses
        if (!typed || (event.key === ' ' && !query)) {
            query = '';
            return null;
        }
        // Claimed even without a match, so that no shortcut fires halfway through a name
        event.preventDefault();
        event.stopPropagation();
        query += fold(event.key);
        typedAt = Date.now();
        return texts().findIndex((text) => fold(text).startsWith(query));
    };
}
