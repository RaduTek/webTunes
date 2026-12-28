import { Link } from 'react-router-dom';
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
    loadingMessage: string;
    emptyMessage: string;
}

export function ListPane({
    title,
    items,
    selectedId,
    loading,
    loadingMessage,
    emptyMessage,
}: ListPaneProps) {
    return (
        <div className={styles.pane}>
            <div className={styles.header}>
                {title} ({items.length})
            </div>
            {loading ? (
                <div className={styles.hint}>{loadingMessage}</div>
            ) : items.length === 0 ? (
                <div className={styles.hint}>{emptyMessage}</div>
            ) : (
                <ul className={styles.list}>
                    {items.map((item) => (
                        <li key={item.id}>
                            <Link
                                to={item.to}
                                className={`${styles.item} ${item.id === selectedId ? styles.selected : ''}`}
                            >
                                <span className={styles.label}>{item.label}</span>
                                <span className={styles.count}>{item.count}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
