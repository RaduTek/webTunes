import type { ReactNode } from 'react';
import styles from './GroupPanel.module.css';

interface GroupPanelProps {
    /** Set into the top border. A checkbox in it stays usable while the panel is disabled. */
    title: ReactNode;
    /** Disables every form control in the panel, other than in the title. */
    disabled?: boolean;
    children: ReactNode;
}

/** A titled box around related settings. */
export function GroupPanel({ title, disabled, children }: GroupPanelProps) {
    return (
        <fieldset className={styles.panel} disabled={disabled}>
            <legend className={styles.title}>{title}</legend>
            {children}
        </fieldset>
    );
}
