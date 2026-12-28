import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import styles from './GlyphButton.module.css';

interface GlyphButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** URL of an SVG whose opaque area is filled with the shared gradient. */
    glyph: string;
    /** Width of the glyph's 20px-tall cell. */
    width?: number;
    selected?: boolean;
}

export function GlyphButton({
    glyph,
    width = 28,
    selected = false,
    className = '',
    ...props
}: GlyphButtonProps) {
    const style = { width, '--glyph': `url("${glyph}")` } as CSSProperties;

    return (
        <button
            type="button"
            className={`${styles.button} ${selected ? styles.selected : ''} ${className}`}
            style={style}
            {...props}
        >
            {/* The wrapper carries the shadows, which the mask would otherwise clip away */}
            <span className={styles.shadow} aria-hidden="true">
                <span className={styles.glyph} />
            </span>
        </button>
    );
}
