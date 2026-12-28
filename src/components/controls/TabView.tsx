import { useId, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import styles from './TabView.module.css';

export interface Tab {
    id: string;
    label: string;
    content: ReactNode;
}

/** A Mac OS tab view: a row of tabs centered on the top edge of the pane that they switch. */
export function TabView({ tabs, label }: { tabs: Tab[]; label: string }) {
    const [selectedId, setSelectedId] = useState(tabs[0].id);
    const prefix = useId();
    const selected = tabs.find((tab) => tab.id === selectedId) ?? tabs[0];

    const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        const index = tabs.indexOf(selected);
        const next = {
            ArrowLeft: (index - 1 + tabs.length) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1,
        }[event.key];
        if (next === undefined) {
            return;
        }
        event.preventDefault();
        setSelectedId(tabs[next].id);
        event.currentTarget.querySelectorAll('button')[next].focus();
    };

    return (
        <div className={styles.tabView}>
            <div
                className={styles.tabs}
                role="tablist"
                aria-label={label}
                onKeyDown={handleKeyDown}
            >
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        id={`${prefix}-tab-${tab.id}`}
                        aria-selected={tab === selected}
                        aria-controls={`${prefix}-pane`}
                        tabIndex={tab === selected ? 0 : -1}
                        className={styles.tab}
                        onClick={() => setSelectedId(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
            {/* Keyed so that each tab starts scrolled to its top */}
            <div
                key={selected.id}
                className={styles.pane}
                role="tabpanel"
                id={`${prefix}-pane`}
                aria-labelledby={`${prefix}-tab-${selected.id}`}
                tabIndex={0}
            >
                {selected.content}
            </div>
        </div>
    );
}
