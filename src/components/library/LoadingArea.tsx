import type { ReactNode } from 'react';
import styles from './LoadingArea.module.css';

/**
 * Holds content that is being replaced: it can't be interacted with meanwhile, and fades only if
 * the wait gets long.
 */
export function LoadingArea({ loading, children }: { loading: boolean; children: ReactNode }) {
    return (
        <div
            className={`${styles.area} ${loading ? styles.loading : ''}`}
            inert={loading}
            aria-busy={loading}
        >
            {children}
        </div>
    );
}
