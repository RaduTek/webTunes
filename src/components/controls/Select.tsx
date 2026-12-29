import type { SelectHTMLAttributes } from 'react';
import styles from './Select.module.css';

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'multiple' | 'size'>;

/** A Mac OS X Aqua pop-up menu button. Its options are `<option>`s. */
export function Select(selectProps: SelectProps) {
    return (
        <span className={styles.control}>
            <select className={styles.select} {...selectProps} />
            <svg className={styles.arrows} viewBox="0 0 7 10" aria-hidden="true">
                <path d="M3.5 0 6.5 4h-6zM3.5 10l-3-4h6z" />
            </svg>
        </span>
    );
}
