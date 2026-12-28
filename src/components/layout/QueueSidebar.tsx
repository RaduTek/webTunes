import {
    memo,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type DragEvent,
    type KeyboardEvent,
    type MouseEvent,
    type RefObject,
} from 'react';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { useShowTrackInfo } from '@/components/info/TrackInfoProvider';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { usePlayerActions, usePlayerState } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Track } from '@/types/media';
import { formatDuration } from '@/utils/format';
import { focusItem, getPageSize, navigateList, revealItem } from '@/utils/listNavigation';
import { getQueueDrag, queueDragSource } from '@/utils/queueDrag';
import styles from './QueueSidebar.module.css';

const QUEUE_ROW_HEIGHT = 36;
const QUEUE_BUCKET_PX = QUEUE_ROW_HEIGHT * 4;
const QUEUE_OVERSCAN = 12;
const DEFAULT_QUEUE_VIEWPORT = 720;

interface QueueRowHandlers {
    play: (index: number) => void;
    keyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
    openMenu: (event: MouseEvent, index: number, isCurrent: boolean) => void;
}

interface QueueRowProps {
    track: Track;
    index: number;
    isCurrent: boolean;
    isTabStop: boolean;
    isMenuTarget: boolean;
    dropPosition: 'before' | 'after' | null;
    currentRef?: RefObject<HTMLLIElement | null>;
    handlersRef: RefObject<QueueRowHandlers>;
}

const QueueRow = memo(function QueueRow({
    track,
    index,
    isCurrent,
    isTabStop,
    isMenuTarget,
    dropPosition,
    currentRef,
    handlersRef,
}: QueueRowProps) {
    const dropClass =
        dropPosition === 'before'
            ? styles.dropBefore
            : dropPosition === 'after'
              ? styles.dropAfter
              : '';

    return (
        <li
            {...queueDragSource({ kind: 'entry', index, track }, track.title)}
            ref={isCurrent ? currentRef : undefined}
            className={`${styles.row} ${isCurrent ? styles.current : ''} ${isMenuTarget ? styles.menuTarget : ''} ${dropClass}`}
            aria-current={isCurrent ? 'true' : undefined}
            onContextMenu={(event) => handlersRef.current.openMenu(event, index, isCurrent)}
        >
            <button
                type="button"
                className={styles.entry}
                tabIndex={isTabStop ? 0 : -1}
                onKeyDown={(event) => handlersRef.current.keyDown(event, index)}
                onDoubleClick={() => handlersRef.current.play(index)}
                onClick={(event) => {
                    // Enter on a focused entry clicks it without a pointer
                    if (event.detail === 0) {
                        handlersRef.current.play(index);
                    }
                }}
            >
                <span className={styles.text}>
                    <span className={styles.title}>{track.title}</span>
                    <span className={styles.artist}>{track.artist}</span>
                </span>
                {isCurrent && <PlayingSpeakerIcon />}
                <span className={styles.duration}>{formatDuration(track.durationSeconds)}</span>
            </button>
        </li>
    );
});

export function QueueSidebar({ width }: { width: number }) {
    const { queue, currentIndex } = usePlayerState();
    const { playQueueIndex, insertInQueue, moveInQueue, moveToNext, removeFromQueue } =
        usePlayerActions();
    const { provider } = useSource();
    const openContextMenu = useContextMenu();
    const showTrackInfo = useShowTrackInfo();
    const [menuIndex, setMenuIndex] = useState<number | null>(null);
    const currentRef = useRef<HTMLLIElement>(null);
    const listRef = useRef<HTMLOListElement>(null);
    /** The gap a drag would drop into, as the index of the entry below it. */
    const [dropIndex, setDropIndex] = useState<number | null>(null);
    const keepScrollRef = useRef(false);
    const pendingFocusIndexRef = useRef<number | null>(null);
    const [viewportHeight, setViewportHeight] = useState(DEFAULT_QUEUE_VIEWPORT);
    const [scrollBucket, setScrollBucket] = useState(0);

    useEffect(() => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        const updateHeight = () => {
            if (list.clientHeight > 0) {
                setViewportHeight((prev) =>
                    prev === list.clientHeight ? prev : list.clientHeight,
                );
            }
        };
        updateHeight();
        if (typeof ResizeObserver === 'undefined') {
            return;
        }
        const observer = new ResizeObserver(updateHeight);
        observer.observe(list);
        return () => observer.disconnect();
    }, [queue.length]);

    const handleListScroll = useCallback(() => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        const nextBucket = Math.floor(list.scrollTop / QUEUE_BUCKET_PX);
        setScrollBucket((prev) => (prev === nextBucket ? prev : nextBucket));
    }, []);

    const windowRange = useMemo(() => {
        if (queue.length === 0) {
            return { start: 0, end: 0, topPad: 0, bottomPad: 0 };
        }
        const approxTop = scrollBucket * QUEUE_BUCKET_PX;
        const start = Math.max(0, Math.floor(approxTop / QUEUE_ROW_HEIGHT) - QUEUE_OVERSCAN);
        const count = Math.ceil(viewportHeight / QUEUE_ROW_HEIGHT) + QUEUE_OVERSCAN * 2 + 4;
        const end = Math.min(queue.length, start + count);
        return {
            start,
            end,
            topPad: start * QUEUE_ROW_HEIGHT,
            bottomPad: (queue.length - end) * QUEUE_ROW_HEIGHT,
        };
    }, [queue.length, scrollBucket, viewportHeight]);

    useEffect(() => {
        // A drop is already in view, and the list shouldn't move away from it
        const keepScroll = keepScrollRef.current;
        keepScrollRef.current = false;
        const list = listRef.current;
        if (keepScroll || !list || currentIndex < 0) {
            return;
        }
        if (currentRef.current) {
            revealItem(list, currentRef.current);
        } else {
            const nextTop = Math.max(
                0,
                currentIndex * QUEUE_ROW_HEIGHT - Math.floor(viewportHeight / 3),
            );
            list.scrollTop = nextTop;
            setScrollBucket(Math.floor(nextTop / QUEUE_BUCKET_PX));
        }
    }, [queue, currentIndex, viewportHeight]);

    useLayoutEffect(() => {
        const pending = pendingFocusIndexRef.current;
        const list = listRef.current;
        if (pending === null || !list) {
            return;
        }
        const offset = pending - windowRange.start;
        if (offset >= 0 && offset < windowRange.end - windowRange.start) {
            const button = list.querySelectorAll<HTMLButtonElement>('button')[offset];
            if (button) {
                pendingFocusIndexRef.current = null;
                focusItem(list, button);
            }
        }
    });

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const list = listRef.current;
        if (!list) {
            return;
        }
        const next = navigateList(event, index, queue.length, {
            pageSize: getPageSize(list, event.currentTarget),
        });
        if (next === null) {
            return;
        }
        const offset = next - windowRange.start;
        if (offset >= 0 && offset < windowRange.end - windowRange.start) {
            focusItem(list, list.querySelectorAll('button')[offset]);
        } else {
            const nextTop = Math.max(0, next * QUEUE_ROW_HEIGHT - Math.floor(viewportHeight / 3));
            list.scrollTop = nextTop;
            setScrollBucket(Math.floor(nextTop / QUEUE_BUCKET_PX));
            pendingFocusIndexRef.current = next;
        }
    };

    const handlersRef = useRef<QueueRowHandlers>(null!);
    handlersRef.current = {
        play: playQueueIndex,
        keyDown: handleKeyDown,
        openMenu: (event, index, isCurrent) => {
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
                    'separator',
                    {
                        label: 'Get Info',
                        onSelect: () => showTrackInfo(queue[index]),
                    },
                ],
                () => setMenuIndex(null),
            );
            setMenuIndex(index);
        },
    };

    const getDropIndex = (clientY: number) => {
        const list = listRef.current;
        if (!list) {
            return queue.length;
        }
        const rect = list.getBoundingClientRect();
        const offsetY = clientY - rect.top + list.scrollTop;
        return Math.max(0, Math.min(queue.length, Math.round(offsetY / QUEUE_ROW_HEIGHT)));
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

    const tabStopIndex = Math.max(0, currentIndex);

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
                <ol ref={listRef} className={styles.list} onScroll={handleListScroll}>
                    {windowRange.topPad > 0 && (
                        <li
                            className={styles.virtualSpacer}
                            style={{ height: windowRange.topPad }}
                            aria-hidden="true"
                        />
                    )}
                    {queue.slice(windowRange.start, windowRange.end).map((track, offset) => {
                        const index = windowRange.start + offset;
                        return (
                            <QueueRow
                                key={`${index}:${track.sourceId}:${track.id}`}
                                track={track}
                                index={index}
                                isCurrent={index === currentIndex}
                                isTabStop={index === tabStopIndex}
                                isMenuTarget={index === menuIndex}
                                dropPosition={
                                    dropIndex === index
                                        ? 'before'
                                        : dropIndex === queue.length && index === queue.length - 1
                                          ? 'after'
                                          : null
                                }
                                currentRef={index === currentIndex ? currentRef : undefined}
                                handlersRef={handlersRef}
                            />
                        );
                    })}
                    {windowRange.bottomPad > 0 && (
                        <li
                            className={styles.virtualSpacer}
                            style={{ height: windowRange.bottomPad }}
                            aria-hidden="true"
                        />
                    )}
                </ol>
            )}
        </aside>
    );
}
