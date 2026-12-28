import type { DragEvent } from 'react';
import type { Track } from '@/types/media';
import { setLibraryDragImage } from './dragImage';

/** What can be dropped on the queue. An album's tracks are fetched on drop when not given. */
export type QueueDrag =
    | { kind: 'tracks'; tracks: Track[] }
    | { kind: 'album'; albumId: string; tracks?: Track[] }
    | { kind: 'entry'; index: number; track: Track };

const DRAG_TYPE = 'application/x-webtunes';

// Browsers hide a drag's data until it is dropped, and it only travels within this page anyway
let dragged: QueueDrag | null = null;

if (typeof window !== 'undefined') {
    window.addEventListener('dragend', () => {
        dragged = null;
    });
}

export function startQueueDrag(event: DragEvent, drag: QueueDrag, label: string) {
    // The innermost source wins, such as an album cover within a track row
    event.stopPropagation();
    dragged = drag;
    event.dataTransfer.setData(DRAG_TYPE, drag.kind);
    event.dataTransfer.setData('text/plain', label);
    event.dataTransfer.effectAllowed = drag.kind === 'entry' ? 'move' : 'copy';
    // Queue entries aren't library items, so they keep the browser's picture of the row
    if (drag.kind !== 'entry') {
        setLibraryDragImage(event, drag.kind);
    }
}

/** The drag under way, unless it is something else, such as a file from the desktop. */
export function getQueueDrag(dataTransfer: DataTransfer): QueueDrag | null {
    return dataTransfer.types.includes(DRAG_TYPE) ? dragged : null;
}

/** Props that make an element draggable onto the queue. */
export function queueDragSource(drag: QueueDrag, label: string) {
    return {
        draggable: true,
        onDragStart: (event: DragEvent) => startQueueDrag(event, drag, label),
    };
}
