import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
} from 'react';
import styles from './ContextMenu.module.css';

export type ContextMenuItem =
    { label: string; onSelect: () => void; disabled?: boolean } | 'separator';

type OpenContextMenu = (
    event: ReactMouseEvent,
    items: ContextMenuItem[],
    onClose?: () => void,
) => void;

interface MenuState {
    key: number;
    x: number;
    y: number;
    items: ContextMenuItem[];
    onClose?: () => void;
}

/** Length of each half of the blink that acknowledges a chosen item. */
const BLINK_MS = 70;
const SCREEN_MARGIN = 4;

const ContextMenuContext = createContext<OpenContextMenu>(() => undefined);

export function ContextMenuProvider({ children }: { children: ReactNode }) {
    const [menu, setMenu] = useState<MenuState | null>(null);
    const menuRef = useRef<MenuState | null>(null);
    const keyRef = useRef(0);

    const show = useCallback((next: MenuState | null) => {
        menuRef.current?.onClose?.();
        menuRef.current = next;
        setMenu(next);
    }, []);

    const open = useCallback<OpenContextMenu>(
        (event, items, onClose) => {
            event.preventDefault();
            event.stopPropagation();
            keyRef.current += 1;
            show({ key: keyRef.current, x: event.clientX, y: event.clientY, items, onClose });
        },
        [show],
    );

    const close = useCallback(() => show(null), [show]);

    // The browser's own menu never shows, even where there is nothing to offer instead
    useEffect(() => {
        const suppress = (event: Event) => event.preventDefault();
        window.addEventListener('contextmenu', suppress);
        return () => window.removeEventListener('contextmenu', suppress);
    }, []);

    return (
        <ContextMenuContext.Provider value={open}>
            {children}
            {menu && <Menu key={menu.key} menu={menu} onClose={close} />}
        </ContextMenuContext.Provider>
    );
}

/** Returns a function that opens a context menu at the pointer of a `contextmenu` event. */
export function useContextMenu(): OpenContextMenu {
    return useContext(ContextMenuContext);
}

function Menu({ menu, onClose }: { menu: MenuState; onClose: () => void }) {
    const ref = useRef<HTMLUListElement>(null);
    const [position, setPosition] = useState({ left: menu.x, top: menu.y });
    const [activeIndex, setActiveIndex] = useState(-1);
    const [chosenIndex, setChosenIndex] = useState<number | null>(null);
    const [blinkOff, setBlinkOff] = useState(false);

    // Keep the menu on screen, flipping to the other side of the pointer if needed
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) {
            return;
        }
        const { offsetWidth: width, offsetHeight: height } = el;
        const fit = (at: number, size: number, limit: number) =>
            Math.max(SCREEN_MARGIN, at + size + SCREEN_MARGIN > limit ? at - size : at);
        setPosition({
            left: fit(menu.x, width, window.innerWidth),
            top: fit(menu.y, height, window.innerHeight),
        });
    }, [menu]);

    useEffect(() => {
        const previousFocus = document.activeElement as HTMLElement | null;
        ref.current?.focus({ preventScroll: true });

        const dismissOutside = (event: Event) => {
            if (!ref.current?.contains(event.target as Node)) {
                onClose();
            }
        };
        window.addEventListener('pointerdown', dismissOutside, true);
        window.addEventListener('wheel', dismissOutside, true);
        window.addEventListener('resize', onClose);
        window.addEventListener('blur', onClose);
        window.addEventListener('hashchange', onClose);
        return () => {
            window.removeEventListener('pointerdown', dismissOutside, true);
            window.removeEventListener('wheel', dismissOutside, true);
            window.removeEventListener('resize', onClose);
            window.removeEventListener('blur', onClose);
            window.removeEventListener('hashchange', onClose);
            previousFocus?.focus?.({ preventScroll: true });
        };
    }, [onClose]);

    useEffect(() => {
        if (chosenIndex === null) {
            return;
        }
        const off = window.setTimeout(() => setBlinkOff(true), 0);
        const on = window.setTimeout(() => setBlinkOff(false), BLINK_MS);
        const done = window.setTimeout(() => {
            const item = menu.items[chosenIndex];
            onClose();
            if (item !== 'separator') {
                item.onSelect();
            }
        }, BLINK_MS * 2);
        return () => {
            window.clearTimeout(off);
            window.clearTimeout(on);
            window.clearTimeout(done);
        };
    }, [chosenIndex, menu, onClose]);

    const isEnabled = (item: ContextMenuItem) => item !== 'separator' && !item.disabled;

    const step = (direction: 1 | -1) => {
        const count = menu.items.length;
        let index = activeIndex < 0 && direction < 0 ? count : activeIndex;
        for (let tries = 0; tries < count; tries++) {
            index = (index + direction + count) % count;
            if (isEnabled(menu.items[index])) {
                setActiveIndex(index);
                return;
            }
        }
    };

    const choose = (index: number) => {
        if (chosenIndex === null && index >= 0 && isEnabled(menu.items[index])) {
            setActiveIndex(index);
            setChosenIndex(index);
        }
    };

    const handleKeyDown = (event: ReactKeyboardEvent) => {
        // Keys belong to the menu while it is open, not to the playback shortcuts
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape' || event.key === 'Tab') {
            onClose();
        } else if (chosenIndex !== null) {
            return;
        } else if (event.key === 'ArrowDown') {
            step(1);
        } else if (event.key === 'ArrowUp') {
            step(-1);
        } else if (event.key === 'Enter' || event.key === ' ') {
            choose(activeIndex);
        }
    };

    return (
        <ul
            ref={ref}
            role="menu"
            tabIndex={-1}
            className={styles.menu}
            style={position}
            aria-activedescendant={activeIndex >= 0 ? `context-menu-${activeIndex}` : undefined}
            onKeyDown={handleKeyDown}
            onPointerLeave={() => chosenIndex === null && setActiveIndex(-1)}
        >
            {menu.items.map((item, index) =>
                item === 'separator' ? (
                    <li key={index} role="separator" className={styles.separator} />
                ) : (
                    <li
                        key={index}
                        id={`context-menu-${index}`}
                        role="menuitem"
                        aria-disabled={item.disabled || undefined}
                        className={`${styles.item} ${index === activeIndex && !blinkOff ? styles.active : ''}`}
                        onPointerEnter={() =>
                            chosenIndex === null && setActiveIndex(item.disabled ? -1 : index)
                        }
                        onClick={() => choose(index)}
                    >
                        {item.label}
                    </li>
                ),
            )}
        </ul>
    );
}
