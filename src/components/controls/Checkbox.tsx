import type { InputHTMLAttributes, ReactNode } from 'react';
import styles from './Checkbox.module.css';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & {
    children: ReactNode;
};

/** A Mac OS X Aqua checkbox with its label. */
export function Checkbox({ children, ...inputProps }: CheckboxProps) {
    return (
        <label className={styles.label}>
            <span className={styles.control}>
                <input type="checkbox" className={styles.box} {...inputProps} />
                {/* Drawn over the box rather than in it, so that its tail can reach outside */}
                <svg className={styles.tick} viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M3.5 10.5 6.5 14 12 3.5" />
                </svg>
            </span>
            {children}
        </label>
    );
}
