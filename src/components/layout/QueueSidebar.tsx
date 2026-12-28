import { useEffect, useRef, useState } from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { usePlayer } from '@/state/PlayerContext';
import { formatDuration } from '@/utils/format';
import styles from './QueueSidebar.module.css';

export function QueueSidebar({ width }: { width: number }) {
    const { state, playQueueIndex, moveToNext, removeFromQueue } = usePlayer();
    const openContextMenu = useContextMenu();
    const [menuIndex, setMenuIndex] = useState<number | null>(null);
    const { queue, currentIndex } = state;
    const currentRef = useRef<HTMLLIElement>(null);

    useEffect(() => {
        currentRef.current?.scrollIntoView?.({ block: 'nearest' });
    }, [queue, currentIndex]);

    return (
        <aside className={styles.sidebar} style={{ width }} aria-label="Queue">
            <h2 className={styles.header}>QUEUE</h2>
            {queue.length === 0 ? (
                <div className={styles.empty}>
                    <MusicNoteIcon width="32" height="32" />
                    <p>Nothing queued</p>
                </div>
            ) : (
                <ol className={styles.list}>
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
