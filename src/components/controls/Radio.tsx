import type { InputHTMLAttributes, ReactNode } from 'react';
import styles from './Radio.module.css';

type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & {
    children: ReactNode;
};

/** A Mac OS X Aqua radio button with its label. */
export function Radio({ children, ...inputProps }: RadioProps) {
    return (
        <label className={styles.label}>
            <input type="radio" className={styles.button} {...inputProps} />
            {children}
        </label>
    );
}
