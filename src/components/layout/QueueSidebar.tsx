import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { formatDuration } from '@/utils/format';
import { focusItem, getPageSize, navigateList, revealItem } from '@/utils/listNavigation';
import { getQueueDrag, queueDragSource } from '@/utils/queueDrag';
import styles from './QueueSidebar.module.css';

export function QueueSidebar({ width }: { width: number }) {
    const { state, playQueueIndex, insertInQueue, moveInQueue, moveToNext, removeFromQueue } =
        usePlayer();
    const { provider } = useSource();
    const openContextMenu = useContextMenu();
    const [menuIndex, setMenuIndex] = useState<number | null>(null);
    const { queue, currentIndex } = state;
    const currentRef = useRef<HTMLLIElement>(null);
    const listRef = useRef<HTMLOListElement>(null);
    /** The gap a drag would drop into, as the index of the entry below it. */
    const [dropIndex, setDropIndex] = useState<number | null>(null);
    const keepScrollRef = useRef(false);

    useEffect(() => {
        // A drop is already in view, and the list shouldn't move away from it
        const keepScroll = keepScrollRef.current;
        keepScrollRef.current = false;
        if (!keepScroll && listRef.current && currentRef.current) {
            revealItem(listRef.current, currentRef.current);
        }
    }, [queue, currentIndex]);

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        const next = navigateList(event, index, queue.length, {
            pageSize: getPageSize(list, event.currentTarget),
        });
        if (next !== null) {
            focusItem(list, list.querySelectorAll('button')[next]);
        }
    };

    const getDropIndex = (clientY: number) => {
        const rows = Array.from(listRef.current?.children ?? []);
        const below = rows.findIndex((row) => {
            const rect = row.getBoundingClientRect();
            return clientY < rect.top + rect.height / 2;
        });
        return below === -1 ? rows.length : below;
    };

    const handleDragOver = (event: DragEvent) => {
        const drag = getQueueDrag(event.dataTransfer);
        if (!drag) {
            return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = drag.kind === 'entry' ? 'move' : 'copy';
        setDropIndex(getDropIndex(event.clientY));
    };

    const handleDrop = async (event: DragEvent) => {
        const drag = getQueueDrag(event.dataTransfer);
        setDropIndex(null);
        if (!drag) {
            return;
        }
        event.preventDefault();
        const index = getDropIndex(event.clientY);

        if (drag.kind === 'entry') {
            const moves = index !== drag.index && index !== drag.index + 1;
            if (moves && queue[drag.index] === drag.track) {
                keepScrollRef.current = true;
                moveInQueue(drag.index, index);
            }
            return;
        }
        try {
            const tracks = drag.tracks?.length
                ? drag.tracks
                : drag.kind === 'album'
                  ? (await provider.getAlbumDetail(drag.albumId)).tracks
                  : [];
            if (tracks.length > 0) {
                keepScrollRef.current = true;
                insertInQueue(tracks, index);
            }
        } catch {
            // Ignore load errors here; the album's detail view surfaces them if opened.
        }
    };

    return (
        <aside
            className={`${styles.sidebar} ${dropIndex !== null && queue.length === 0 ? styles.dropEmpty : ''}`}
            style={{ width }}
            aria-label="Queue"
            onDragOver={handleDragOver}
            onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDropIndex(null);
                }
            }}
            onDrop={handleDrop}
        >
            <h2 className={styles.header}>QUEUE</h2>
            {queue.length === 0 ? (
                <div className={styles.empty}>
                    <MusicNoteIcon width="32" height="32" />
                    <p>Nothing queued</p>
                </div>
            ) : (
                <ol ref={listRef} className={styles.list}>
                    {queue.map((track, index) => {
                        const isCurrent = index === currentIndex;
                        const dropClass =
                            dropIndex === index
                                ? styles.dropBefore
                                : dropIndex === queue.length && index === queue.length - 1
                                  ? styles.dropAfter
                                  : '';
                        return (
                            <li
                                {...queueDragSource({ kind: 'entry', index, track }, track.title)}
                                key={`${index}:${track.sourceId}:${track.id}`}
                                ref={isCurrent ? currentRef : undefined}
                                className={`${styles.row} ${isCurrent ? styles.current : ''} ${index === menuIndex ? styles.menuTarget : ''} ${dropClass}`}
                                aria-current={isCurrent ? 'true' : undefined}
                                onContextMenu={(event) => {
                                    openContextMenu(
                                        event,
                                        [
                                            {
                                                label: 'Play',
                                                onSelect: () => playQueueIndex(index),
                                            },
                                            {
                                                label: 'Play next',
                                                disabled: isCurrent,
                                                onSelect: () => moveToNext(index),
                                            },
                                            'separator',
                                            {
                                                label: 'Remove from queue',
                                                onSelect: () => removeFromQueue(index),
                                            },
                                        ],
                                        () => setMenuIndex(null),
                                    );
                                    setMenuIndex(index);
                                }}
                            >
                                <button
                                    type="button"
                                    className={styles.entry}
                                    tabIndex={index === Math.max(0, currentIndex) ? 0 : -1}
                                    onKeyDown={(event) => handleKeyDown(event, index)}
                                    onDoubleClick={() => playQueueIndex(index)}
                                    onClick={(event) => {
                                        // Enter on a focused entry clicks it without a pointer
                                        if (event.detail === 0) {
                                            playQueueIndex(index);
                                        }
                                    }}
                                >
                                    <span className={styles.text}>
                                        <span className={styles.title}>{track.title}</span>
                                        <span className={styles.artist}>{track.artist}</span>
                                    </span>
                                    {isCurrent && <PlayingSpeakerIcon />}
                                    <span className={styles.duration}>
                                        {formatDuration(track.durationSeconds)}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ol>
            )}
        </aside>
    );
}
