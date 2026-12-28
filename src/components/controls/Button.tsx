import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'color'> & {
    /** Gray metal, blue gel for the main action, or red lettering for a destructive one. */
    color?: 'gray' | 'blue' | 'red';
    shape?: 'rounded' | 'pill';
};

export function Button({
    color = 'gray',
    shape = 'rounded',
    type = 'button',
    ...buttonProps
}: ButtonProps) {
    return (
        <button
            type={type}
            className={`${styles.button} ${styles[color]} ${styles[shape]}`}
            {...buttonProps}
        />
    );
}
