import { useEffect, useRef } from 'react';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { usePlayer } from '@/state/PlayerContext';
import { formatDuration } from '@/utils/format';
import styles from './QueueSidebar.module.css';

export function QueueSidebar({ width }: { width: number }) {
    const { state, playQueueIndex } = usePlayer();
    const { queue, currentIndex } = state;
    const currentRef = useRef<HTMLLIElement>(null);

    useEffect(() => {
        currentRef.current?.scrollIntoView?.({ block: 'nearest' });
    }, [queue, currentIndex]);

    return (
        <aside className={styles.sidebar} style={{ width }} aria-label="Queue">
            <h2 className={styles.header}>QUEUE</h2>
            {queue.length === 0 ? (
                <p className={styles.empty}>Nothing queued</p>
            ) : (
                <ol className={styles.list}>
                    {queue.map((track, index) => {
                        const isCurrent = index === currentIndex;
                        return (
                            <li
                                key={`${index}:${track.sourceId}:${track.id}`}
                                ref={isCurrent ? currentRef : undefined}
                                className={`${styles.row} ${isCurrent ? styles.current : ''}`}
                                aria-current={isCurrent ? 'true' : undefined}
                            >
                                <button
                                    type="button"
                                    className={styles.entry}
                                    onClick={() => playQueueIndex(index)}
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
