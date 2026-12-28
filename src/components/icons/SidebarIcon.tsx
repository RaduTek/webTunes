import type { CSSProperties } from 'react';
import styles from './SidebarIcon.module.css';

interface SidebarIconProps {
    /** URL of an 18px SVG mask; partial opacity in it gives the secondary tone. */
    glyph: string;
}

export function SidebarIcon({ glyph }: SidebarIconProps) {
    const style = { '--glyph': `url("${glyph}")` } as CSSProperties;

    return (
        /* The wrapper carries the shadows, which the mask would otherwise clip away */
        <span className={styles.icon} style={style} aria-hidden="true">
            <span className={styles.glyph} />
        </span>
    );
}
