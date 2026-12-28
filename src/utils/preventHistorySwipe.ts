/** Whether an element or one of its ancestors can still scroll horizontally towards `deltaX`. */
export function canScrollX(target: EventTarget | null, deltaX: number): boolean {
    let node = target instanceof Element ? target : null;
    for (; node; node = node.parentElement) {
        const maxScroll = node.scrollWidth - node.clientWidth;
        if (maxScroll <= 0 || !/auto|scroll/.test(getComputedStyle(node).overflowX)) {
            continue;
        }
        // One px of slack: scrollLeft is fractional on scaled displays.
        if (deltaX < 0 ? node.scrollLeft > 0 : node.scrollLeft < maxScroll - 1) {
            return true;
        }
    }
    return false;
}

/**
 * Stops horizontal touchpad and touchscreen swipes from navigating back/forward, by cancelling
 * those that nothing on the page can scroll with. Returns a function that removes the listeners.
 */
export function preventHistorySwipe(): () => void {
    let start: { x: number; y: number } | null = null;

    const handleWheel = (event: WheelEvent) => {
        // Ctrl marks a pinch zoom.
        if (event.defaultPrevented || event.ctrlKey) {
            return;
        }
        if (
            Math.abs(event.deltaX) > Math.abs(event.deltaY) &&
            !canScrollX(event.target, event.deltaX)
        ) {
            event.preventDefault();
        }
    };

    const handleTouchStart = (event: TouchEvent) => {
        // Inputs need their own drags (slider thumbs, text selection).
        const isInput = event.target instanceof HTMLInputElement;
        const [touch] = event.touches;
        start =
            event.touches.length === 1 && !isInput ? { x: touch.clientX, y: touch.clientY } : null;
    };

    // The browser commits to a gesture on its first movement, so only that one is judged.
    let blocked = false;
    const handleTouchMove = (event: TouchEvent) => {
        if (start) {
            const deltaX = start.x - event.touches[0].clientX;
            const deltaY = start.y - event.touches[0].clientY;
            blocked = Math.abs(deltaX) > Math.abs(deltaY) && !canScrollX(event.target, deltaX);
            start = null;
        }
        if (blocked && event.cancelable) {
            event.preventDefault();
        }
    };

    const handleTouchEnd = () => {
        start = null;
        blocked = false;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchEnd);

    return () => {
        window.removeEventListener('wheel', handleWheel);
        window.removeEventListener('touchstart', handleTouchStart);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
        window.removeEventListener('touchcancel', handleTouchEnd);
    };
}
