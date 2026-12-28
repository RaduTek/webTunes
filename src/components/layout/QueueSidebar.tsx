import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { usePlayer } from '@/state/PlayerContext';
import { formatDuration } from '@/utils/format';
import { focusItem, getPageSize, navigateList, revealItem } from '@/utils/listNavigation';
import styles from './QueueSidebar.module.css';

export function QueueSidebar({ width }: { width: number }) {
    const { state, playQueueIndex, moveToNext, removeFromQueue } = usePlayer();
    const openContextMenu = useContextMenu();
    const [menuIndex, setMenuIndex] = useState<number | null>(null);
    const { queue, currentIndex } = state;
    const currentRef = useRef<HTMLLIElement>(null);
    const listRef = useRef<HTMLOListElement>(null);

    useEffect(() => {
        if (listRef.current && currentRef.current) {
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

    return (
        <aside className={styles.sidebar} style={{ width }} aria-label="Queue">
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
                        return (
                            <li
                                key={`${index}:${track.sourceId}:${track.id}`}
                                ref={isCurrent ? currentRef : undefined}
                                className={`${styles.row} ${isCurrent ? styles.current : ''} ${index === menuIndex ? styles.menuTarget : ''}`}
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
