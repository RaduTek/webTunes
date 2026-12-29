import { useTabKeys } from '@/hooks/useTabKeys';
import styles from './TabBar.module.css';

interface TabBarProps<Id extends string> {
    tabs: { id: Id; label: string }[];
    selectedId: Id;
    onSelect: (id: Id) => void;
    label: string;
    /** Ties the tabs to their pane: its id is `<prefix>-panel`, labelled by `<prefix>-tab-<id>`. */
    idPrefix: string;
}

/** A strip of tabs across the top of a view. The view keeps track of which one is selected. */
export function TabBar<Id extends string>({
    tabs,
    selectedId,
    onSelect,
    label,
    idPrefix,
}: TabBarProps<Id>) {
    const handleKeyDown = useTabKeys(
        tabs.map((tab) => tab.id),
        selectedId,
        (id) => onSelect(id as Id),
    );

    return (
        <div className={styles.bar} role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
            {tabs.map(({ id, label: tabLabel }) => (
                <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`${idPrefix}-tab-${id}`}
                    aria-selected={id === selectedId}
                    aria-controls={`${idPrefix}-panel`}
                    tabIndex={id === selectedId ? 0 : -1}
                    className={styles.tab}
                    onClick={() => onSelect(id)}
                >
                    {tabLabel}
                </button>
            ))}
        </div>
    );
}
