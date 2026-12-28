import styles from './ProgressBar.module.css';

interface ProgressBarProps {
    value: number;
    /** 0 while the amount of work isn't known yet, which fills the whole bar. */
    max: number;
    label: string;
}

/** A Mac OS X Aqua progress bar. */
export function ProgressBar({ value, max, label }: ProgressBarProps) {
    const known = max > 0;
    const percent = known ? Math.min(100, (value / max) * 100) : 100;
    return (
        <div
            className={styles.track}
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={known ? max : undefined}
            aria-valuenow={known ? value : undefined}
        >
            {(!known || value > 0) && (
                <div
                    className={styles.fill}
                    // The extra 2px reach over the track's border at both ends
                    style={{ width: `calc(${percent}% + 2px)` }}
                />
            )}
        </div>
    );
}
