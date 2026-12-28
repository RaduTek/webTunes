import {
    useEffect,
    useId,
    useRef,
    type KeyboardEvent as ReactKeyboardEvent,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
    type RefObject,
} from 'react';
import styles from './Modal.module.css';

/** How much of the title bar stays in view, so that the window can be dragged back. */
const DRAG_MARGIN = 40;

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]';

interface ModalProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
}

interface DragSession {
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    minDx: number;
    maxDx: number;
    minDy: number;
    maxDy: number;
}

/** Moving the window by its title bar. It opens centered every time. */
function useWindowDrag(windowRef: RefObject<HTMLDivElement | null>) {
    const offsetRef = useRef({ x: 0, y: 0 });
    const dragRef = useRef<DragSession | null>(null);
    const pendingRef = useRef<{ x: number; y: number } | null>(null);
    const rafRef = useRef<number | null>(null);

    const flush = () => {
        rafRef.current = null;
        const drag = dragRef.current;
        const pending = pendingRef.current;
        const el = windowRef.current;
        if (!drag || !pending || !el) {
            return;
        }
        const x = Math.round(
            drag.startOffsetX + Math.min(drag.maxDx, Math.max(drag.minDx, pending.x - drag.startX)),
        );
        const y = Math.round(
            drag.startOffsetY + Math.min(drag.maxDy, Math.max(drag.minDy, pending.y - drag.startY)),
        );
        offsetRef.current = { x, y };
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    useEffect(() => {
        return () => {
            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };
    }, []);

    const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
        if (event.button !== 0 || (event.target as Element).closest('button')) {
            return;
        }
        const titleBar = event.currentTarget;
        const rect = titleBar.getBoundingClientRect();
        dragRef.current = {
            startX: event.clientX,
            startY: event.clientY,
            startOffsetX: offsetRef.current.x,
            startOffsetY: offsetRef.current.y,
            minDx: DRAG_MARGIN - rect.right,
            maxDx: window.innerWidth - DRAG_MARGIN - rect.left,
            minDy: -rect.top,
            maxDy: window.innerHeight - rect.bottom,
        };
        pendingRef.current = null;
        // Moves keep coming when the pointer outruns the title bar or leaves the page
        titleBar.setPointerCapture(event.pointerId);
        event.preventDefault();
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
        if (!dragRef.current) {
            return;
        }
        pendingRef.current = { x: event.clientX, y: event.clientY };
        if (rafRef.current === null) {
            rafRef.current = requestAnimationFrame(flush);
        }
    };

    const onLostPointerCapture = () => {
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            flush();
        }
        dragRef.current = null;
        pendingRef.current = null;
    };

    return {
        titleBarProps: {
            onPointerDown,
            onPointerMove,
            onLostPointerCapture,
        },
    };
}

/** A window over the rest of the app, which is out of reach until it is closed. */
export function Modal({ title, onClose, children }: ModalProps) {
    const ref = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const drag = useWindowDrag(ref);

    useEffect(() => {
        const previousFocus = document.activeElement as HTMLElement | null;
        ref.current?.focus({ preventScroll: true });
        return () => previousFocus?.focus?.({ preventScroll: true });
    }, []);

    const handleKeyDown = (event: ReactKeyboardEvent) => {
        // Keys belong to the window while it is open, not to the playback shortcuts
        event.stopPropagation();
        if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
        } else if (event.key === 'Tab') {
            const stops = Array.from(
                ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
            ).filter((el) => el.tabIndex >= 0 && !el.closest('[hidden]'));
            const at = stops.indexOf(document.activeElement as HTMLElement);
            const step = event.shiftKey ? -1 : 1;
            const from = at < 0 && event.shiftKey ? 0 : at;
            event.preventDefault();
            stops[(from + step + stops.length) % stops.length]?.focus();
        }
    };

    return (
        <div
            className={styles.scrim}
            // A click beside the window leaves focus inside it
            onMouseDown={(event) => event.target === event.currentTarget && event.preventDefault()}
        >
            <div
                ref={ref}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={styles.window}
                onKeyDown={handleKeyDown}
            >
                <header className={styles.titleBar} {...drag.titleBarProps}>
                    <button
                        type="button"
                        className={styles.close}
                        aria-label="Close"
                        onClick={onClose}
                    />
                    <h2 id={titleId} className={styles.title}>
                        {title}
                    </h2>
                </header>
                <div className={styles.content}>{children}</div>
            </div>
        </div>
    );
}
