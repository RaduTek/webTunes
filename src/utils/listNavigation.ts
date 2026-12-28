/** How many neighbouring items stay visible past a selected one. */
const CONTEXT_ITEMS = 3;

/**
 * Scrolls a list so the item keeps a few neighbours between itself and either edge. Only the
 * ends of the list can reach an edge, as there is nothing further to scroll to.
 */
export function revealItem(scroller: HTMLElement, item: HTMLElement, context = CONTEXT_ITEMS) {
    const view = scroller.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    // Rects include CSS transforms (the flipping Cover Flow card), scroll offsets don't
    const scale = scroller.offsetHeight > 0 ? view.height / scroller.offsetHeight || 1 : 1;
    const height = rect.height / scale;
    const top = (rect.top - view.top) / scale - scroller.clientTop + scroller.scrollTop;
    // A short list can't spare the full margin on both sides, so the item is centred instead
    const margin = Math.max(0, Math.min(context * height, (scroller.clientHeight - height) / 2));

    if (top - margin < scroller.scrollTop) {
        scroller.scrollTop = top - margin;
    } else if (top + height + margin > scroller.scrollTop + scroller.clientHeight) {
        scroller.scrollTop = top + height + margin - scroller.clientHeight;
    }
}

/** Focuses an item of a list and scrolls it into comfortable view. */
export function focusItem(scroller: HTMLElement, item: HTMLElement, context?: number) {
    item.focus({ preventScroll: true });
    revealItem(scroller, item, context);
}

/** The number of items that Page Up and Page Down jump over. */
export function getPageSize(scroller: HTMLElement, item: HTMLElement): number {
    if (item.offsetHeight === 0) {
        return 1;
    }
    return Math.max(1, Math.floor(scroller.clientHeight / item.offsetHeight) - 1);
}

interface NavigationKeyEvent {
    key: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    preventDefault: () => void;
}

/**
 * The index a navigation key leads to from `index`, or null if the key isn't one. Lists laid out
 * as a grid pass their column count, which also enables the left and right arrows.
 */
export function navigateList(
    event: NavigationKeyEvent,
    index: number,
    count: number,
    { pageSize = 1, columns = 1 }: { pageSize?: number; columns?: number } = {},
): number | null {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || count === 0) {
        return null;
    }
    let next: number;
    switch (event.key) {
        case 'ArrowUp':
            next = index - columns >= 0 ? index - columns : index;
            break;
        case 'ArrowDown':
            // From the row above a shorter last row, land on the final item
            next =
                Math.floor(index / columns) < Math.floor((count - 1) / columns)
                    ? index + columns
                    : index;
            break;
        case 'ArrowLeft':
        case 'ArrowRight':
            if (columns === 1) {
                return null;
            }
            next = index + (event.key === 'ArrowLeft' ? -1 : 1);
            break;
        case 'PageUp':
            next = index - pageSize * columns;
            break;
        case 'PageDown':
            next = index + pageSize * columns;
            break;
        case 'Home':
            next = 0;
            break;
        case 'End':
            next = count - 1;
            break;
        default:
            return null;
    }
    // Claimed even at either end, so the list doesn't scroll away from the selection
    event.preventDefault();
    return Math.max(0, Math.min(count - 1, next));
}
