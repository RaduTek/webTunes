import type { DragEvent } from 'react';
import styles from './dragImage.module.css';

const NOTE =
    '<path d="M9 3v10.6A3.5 3.5 0 1 0 11 17V7h7v4.6A3.5 3.5 0 1 0 20 15V3z" fill="currentColor"/>';

const SONG_ICON = `<svg class="${styles.page}" viewBox="0 0 52 64" width="52" height="64">
    <path d="M2.5 1.5h33L49.5 15.5v47h-47z" fill="#fff" stroke="#8a8a8a"/>
    <path d="M35.5 1.5v14h14z" fill="#e4e4e4" stroke="#8a8a8a" stroke-linejoin="round"/>
    <svg x="12" y="23" width="28" height="28" viewBox="0 0 24 24" class="${styles.note}">${NOTE}</svg>
</svg>`;

/**
 * The cover already shown by the dragged element, or a stand-in when it has none. Painted onto a
 * canvas right away: a new <img> may not be drawn yet when the browser takes its picture.
 */
function createCover(source: Element): HTMLElement {
    const shown = source.querySelector('img');
    if (shown?.complete && shown.naturalWidth > 0) {
        const cover = document.createElement('canvas');
        // Twice the displayed size, to stay sharp on high-density screens
        cover.width = cover.height = 128;
        cover.className = styles.cover;
        // Scaled to fill the square, overflowing evenly. Not cropped with a source rectangle,
        // which Firefox gets wrong for SVGs that have no size of their own.
        const scale = cover.width / Math.min(shown.naturalWidth, shown.naturalHeight);
        const width = shown.naturalWidth * scale;
        const height = shown.naturalHeight * scale;
        cover
            .getContext('2d')
            ?.drawImage(
                shown,
                (cover.width - width) / 2,
                (cover.height - height) / 2,
                width,
                height,
            );
        return cover;
    }
    const placeholder = document.createElement('div');
    placeholder.className = `${styles.cover} ${styles.placeholder}`;
    placeholder.innerHTML = `<svg viewBox="0 0 24 24" width="32" height="32">${NOTE}</svg>`;
    return placeholder;
}

/** Replaces the browser's snapshot of the dragged element with an icon for what it holds. */
export function setLibraryDragImage(event: DragEvent, kind: 'tracks' | 'album') {
    const image = document.createElement('div');
    image.className = styles.image;
    if (kind === 'album') {
        image.append(createCover(event.currentTarget));
    } else {
        image.innerHTML = SONG_ICON;
    }
    document.body.append(image);
    // The offset from the pointer is padding, as not every browser accepts a negative hotspot
    event.dataTransfer.setDragImage(image, 0, 0);
    // The browser takes its picture once this event is over
    setTimeout(() => image.remove());
}
