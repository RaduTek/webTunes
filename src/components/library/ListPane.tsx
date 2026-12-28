import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTypeAhead } from '@/hooks/useTypeAhead';
import { focusItem, getPageSize, navigateList, revealItem } from '@/utils/listNavigation';
import { LoadingArea } from './LoadingArea';
import styles from './ListPane.module.css';

export interface ListPaneItem {
    id: string;
    label: string;
    count: number;
    to: string;
}

interface ListPaneProps {
    title: string;
    items: ListPaneItem[];
    selectedId: string | null;
    loading: boolean;
    emptyMessage: string;
}

export function ListPane({ title, items, selectedId, loading, emptyMessage }: ListPaneProps) {
    const navigate = useNavigate();
    const listRef = useRef<HTMLUListElement>(null);
    const clickedIdRef = useRef<string | null>(null);
    const tabStopId = items.some((item) => item.id === selectedId) ? selectedId : items[0]?.id;

    useEffect(() => {
        // A clicked item is already in view, and the list shouldn't move under the pointer
        const clicked = clickedIdRef.current === selectedId;
        clickedIdRef.current = null;
        const list = listRef.current;
        const selected = list?.querySelector<HTMLElement>('[aria-current]');
        if (!clicked && list && selected) {
            revealItem(list, selected);
        }
    }, [selectedId, loading]);

    const typeAhead = useTypeAhead();

    const handleKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        const next =
            typeAhead(event, () => items.map((item) => item.label)) ??
            navigateList(event, index, items.length, {
                pageSize: getPageSize(list, event.currentTarget),
            });
        if (next === null || next < 0 || next === index) {
            return;
        }
        // Replaced, so that Back doesn't retrace every item passed over
        navigate(items[next].to, { replace: true });
        focusItem(list, list.querySelectorAll('a')[next]);
    };
    return (
        <div className={styles.pane}>
            <div className={styles.header}>
                {title} ({items.length})
            </div>
            <LoadingArea loading={loading}>
                {items.length === 0 ? (
                    !loading && <div className={styles.hint}>{emptyMessage}</div>
                ) : (
                    <ul ref={listRef} className={styles.list}>
                        {items.map((item, index) => (
                            <li key={item.id}>
                                <Link
                                    to={item.to}
                                    tabIndex={item.id === tabStopId ? 0 : -1}
                                    aria-current={item.id === selectedId ? 'true' : undefined}
                                    onClick={(event) => {
                                        if (item.id !== selectedId) {
                                            clickedIdRef.current = item.id;
                                        }
                                        // Safari doesn't focus links on click
                                        event.currentTarget.focus({ preventScroll: true });
                                    }}
                                    onKeyDown={(event) => handleKeyDown(event, index)}
                                    className={`${styles.item} ${item.id === selectedId ? styles.selected : ''}`}
                                >
                                    <span className={styles.label}>{item.label}</span>
                                    <span className={styles.count}>{item.count}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </LoadingArea>
        </div>
    );
}
