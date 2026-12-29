import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Checkbox } from '@/components/controls/Checkbox';
import { useTypeAhead } from '@/hooks/useTypeAhead';
import { navigateList } from '@/utils/listNavigation';
import styles from './Checklist.module.css';

const ROW_HEIGHT = 20;
const VISIBLE_ROWS = 9;
const LIST_HEIGHT = ROW_HEIGHT * VISIBLE_ROWS;
/** Rows rendered beyond either edge, and how far to scroll before rendering again. */
const OVERSCAN = 8;
const BUCKET_ROWS = 4;

export interface ChecklistItem {
    id: string;
    label: string;
}

interface ChecklistProps {
    items: ChecklistItem[];
    checkedIds: ReadonlySet<string>;
    onToggle: (id: string) => void;
    label: string;
    disabled?: boolean;
}

/**
 * A scrolling list of checkboxes that renders only the rows in view. The list itself holds the
 * focus, so that scrolling the current row away doesn't lose it.
 */
export function Checklist({ items, checkedIds, onToggle, label, disabled }: ChecklistProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const [bucket, setBucket] = useState(0);
    const [activeIndex, setActiveIndex] = useState(0);
    const typeAhead = useTypeAhead();
    const prefix = useId();

    const start = Math.max(0, bucket * BUCKET_ROWS - OVERSCAN);
    const end = Math.min(
        items.length,
        bucket * BUCKET_ROWS + BUCKET_ROWS + VISIBLE_ROWS + OVERSCAN,
    );

    const updateBucket = (scrollTop: number) =>
        setBucket(Math.floor(scrollTop / (ROW_HEIGHT * BUCKET_ROWS)));

    const activate = (index: number) => {
        setActiveIndex(index);
        const list = listRef.current;
        if (!list) {
            return;
        }
        const top = index * ROW_HEIGHT;
        list.scrollTop = Math.max(top + ROW_HEIGHT - LIST_HEIGHT, Math.min(top, list.scrollTop));
        updateBucket(list.scrollTop);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if (disabled || items.length === 0) {
            return;
        }
        const next =
            typeAhead(event, () => items.map((item) => item.label)) ??
            navigateList(event, activeIndex, items.length, { pageSize: VISIBLE_ROWS - 1 });
        if (next !== null) {
            if (next >= 0) {
                activate(next);
            }
        } else if (event.key === ' ' && !event.ctrlKey && !event.altKey && !event.metaKey) {
            // Kept from the player, which it would play or pause
            event.preventDefault();
            event.stopPropagation();
            activate(activeIndex);
            onToggle(items[activeIndex].id);
        }
    };

    const handleClick = (event: MouseEvent) => {
        const row = (event.target as Element).closest<HTMLElement>('[data-index]');
        if (disabled || !row) {
            return;
        }
        const index = Number(row.dataset.index);
        setActiveIndex(index);
        onToggle(items[index].id);
    };

    const activeRendered = activeIndex >= start && activeIndex < end;

    return (
        <div
            ref={listRef}
            className={styles.list}
            style={{ height: LIST_HEIGHT + 2 }}
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
            aria-disabled={disabled}
            aria-activedescendant={activeRendered ? `${prefix}-${activeIndex}` : undefined}
            tabIndex={disabled ? -1 : 0}
            onScroll={(event) => updateBucket(event.currentTarget.scrollTop)}
            onKeyDown={handleKeyDown}
            onClick={handleClick}
        >
            <div role="presentation" style={{ height: items.length * ROW_HEIGHT }}>
                <div
                    role="presentation"
                    style={{ transform: `translateY(${start * ROW_HEIGHT}px)` }}
                >
                    {items.slice(start, end).map((item, offset) => {
                        const index = start + offset;
                        const checked = checkedIds.has(item.id);
                        return (
                            <div
                                key={item.id}
                                id={`${prefix}-${index}`}
                                data-index={index}
                                className={`${styles.row} ${index === activeIndex ? styles.active : ''}`}
                                style={{ height: ROW_HEIGHT }}
                                role="option"
                                aria-label={item.label}
                                aria-selected={checked}
                                aria-posinset={index + 1}
                                aria-setsize={items.length}
                            >
                                {/* Only the look of a checkbox: the row is what gets clicked */}
                                <span className={styles.look} aria-hidden="true">
                                    <Checkbox checked={checked} readOnly tabIndex={-1}>
                                        <span className={styles.text}>{item.label}</span>
                                    </Checkbox>
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
