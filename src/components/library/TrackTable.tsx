import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent as ReactKeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
} from 'react';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useTrackMenuItems } from '@/components/menu/useTrackMenuItems';
import { useTypeAhead } from '@/hooks/useTypeAhead';
import { usePlayer } from '@/state/PlayerContext';
import type { Track } from '@/types/media';
import type { SortDirection, SortField } from '@/types/source';
import { formatDuration } from '@/utils/format';
import { focusItem, getPageSize, navigateList, revealItem } from '@/utils/listNavigation';
import {
    applyColumnResize,
    computeColumnCssWidths,
    loadColumnSizes,
    saveColumnSizes,
    type ColumnSizeState,
    type DynamicColumnId,
    type TrackColumnId,
} from './tableColumnSizing';
import { TrackRow, type AlbumTrackGroup, type TrackRowHandlers } from './TrackRow';
import styles from './TrackTable.module.css';

interface TrackTableProps {
    tracks: Track[];
    showAlbumColumn?: boolean;
    showArtistColumn?: boolean;
    showTrackNumber?: boolean;
    albumArtList?: boolean;
    emptyMessage?: string;
    selectedAlbumId?: string | null;
    onSelectTrack?: (track: Track) => void;
}

function compareTracks(a: Track, b: Track, field: SortField, direction: SortDirection): number {
    let result = 0;
    switch (field) {
        case 'title':
            result = a.title.localeCompare(b.title);
            break;
        case 'artist':
            result = a.artist.localeCompare(b.artist) || a.album.localeCompare(b.album);
            break;
        case 'album':
            result = a.album.localeCompare(b.album) || a.trackNumber - b.trackNumber;
            break;
        case 'genre':
            result = a.genre.localeCompare(b.genre) || a.title.localeCompare(b.title);
            break;
        case 'duration':
            result = a.durationSeconds - b.durationSeconds;
            break;
        case 'plays':
            result = a.playCount - b.playCount;
            break;
        case 'trackNumber':
            result = a.discNumber - b.discNumber || a.trackNumber - b.trackNumber;
            break;
    }
    return direction === 'asc' ? result : -result;
}

/** What a track shows in a column, which is what typing jumps by. */
function columnText(track: Track, field: SortField): string {
    switch (field) {
        case 'title':
        case 'artist':
        case 'album':
        case 'genre':
            return track[field];
        case 'duration':
            return formatDuration(track.durationSeconds);
        case 'plays':
            return String(track.playCount);
        case 'trackNumber':
            return String(track.trackNumber);
    }
}

/**
 * Collects each album's tracks before ordering the albums, so that an album is never split,
 * however its tracks' own artists and numbers interleave with those of other albums.
 */
function groupByAlbum(
    tracks: Track[],
    field: 'album' | 'artist',
    direction: SortDirection,
): AlbumTrackGroup[] {
    const groups = new Map<string, AlbumTrackGroup>();
    const inAlbumOrder = [...tracks].sort((a, b) => compareTracks(a, b, 'trackNumber', direction));
    for (const track of inAlbumOrder) {
        const key = track.albumId || `${track.albumArtist || track.artist}::${track.album}`;
        const group = groups.get(key);
        if (group) {
            group.tracks.push(track);
            group.artworkUrl ||= track.artworkUrl;
        } else {
            groups.set(key, {
                key,
                albumId: track.albumId,
                album: track.album || 'Unknown Album',
                artist: track.albumArtist || track.artist || 'Unknown Artist',
                year: track.year,
                artworkUrl: track.artworkUrl,
                tracks: [track],
            });
        }
    }
    const sign = direction === 'asc' ? 1 : -1;
    return [...groups.values()].sort((a, b) => {
        const byAlbum = a.album.localeCompare(b.album);
        const byArtist = a.artist.localeCompare(b.artist);
        return sign * (field === 'album' ? byAlbum || byArtist : byArtist || byAlbum);
    });
}

export function TrackTable({
    tracks,
    showAlbumColumn = true,
    showArtistColumn = true,
    showTrackNumber = false,
    albumArtList = false,
    emptyMessage = 'No songs found.',
    selectedAlbumId = null,
    onSelectTrack,
}: TrackTableProps) {
    const { currentTrack, state, playTrack } = usePlayer();
    const openContextMenu = useContextMenu();
    const trackMenuItems = useTrackMenuItems();
    const albumMenuItems = useAlbumMenuItems();
    const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
    const [sortField, setSortField] = useState<SortField>(
        showTrackNumber ? 'trackNumber' : albumArtList ? 'album' : 'artist',
    );
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [columnSizes, setColumnSizes] = useState<ColumnSizeState>(() => loadColumnSizes());
    const columnSizesRef = useRef(columnSizes);
    columnSizesRef.current = columnSizes;

    const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
    const headerRefs = useRef<Partial<Record<TrackColumnId, HTMLTableCellElement | null>>>({});
    const headerWrapRef = useRef<HTMLDivElement | null>(null);
    const bodyWrapRef = useRef<HTMLDivElement | null>(null);
    const [scrollbarWidth, setScrollbarWidth] = useState(0);

    // Adjusted during render, not in an effect: album list view must never be drawn with the
    // list view's sort, even for one frame
    const [prevAlbumArtList, setPrevAlbumArtList] = useState(albumArtList);
    if (albumArtList !== prevAlbumArtList) {
        setPrevAlbumArtList(albumArtList);
        if (albumArtList && sortField !== 'album') {
            setSortField('album');
            setSortDirection('asc');
        }
    }

    const showGroupedArtwork = albumArtList && (sortField === 'album' || sortField === 'artist');

    const albumGroups = useMemo<AlbumTrackGroup[]>(
        () => (showGroupedArtwork ? groupByAlbum(tracks, sortField, sortDirection) : []),
        [showGroupedArtwork, tracks, sortField, sortDirection],
    );

    const sortedTracks = useMemo(() => {
        if (showGroupedArtwork) {
            return albumGroups.flatMap((group) => group.tracks);
        }
        return [...tracks].sort((a, b) => compareTracks(a, b, sortField, sortDirection));
    }, [showGroupedArtwork, albumGroups, tracks, sortField, sortDirection]);

    const selectedTrackIdRef = useRef<string | null>(null);
    selectedTrackIdRef.current = selectedTrackId;

    useEffect(() => {
        if (!selectedAlbumId) {
            return;
        }
        const currentSelected = sortedTracks.find((t) => t.id === selectedTrackIdRef.current);
        if (currentSelected && currentSelected.albumId === selectedAlbumId) {
            return;
        }
        const firstMatch = sortedTracks.find((track) => track.albumId === selectedAlbumId);
        if (!firstMatch) {
            return;
        }
        setSelectedTrackId(firstMatch.id);
        const row = rowRefs.current.get(firstMatch.id);
        if (row && bodyWrapRef.current) {
            revealItem(bodyWrapRef.current, row);
        }
    }, [selectedAlbumId, sortedTracks]);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const renderSortArrow = (field: SortField) => {
        if (sortField !== field) {
            return null;
        }
        return <span className={styles.sortArrow}>{sortDirection === 'asc' ? '▲' : '▼'}</span>;
    };

    const effectiveShowAlbumColumn = showAlbumColumn && !showGroupedArtwork;
    const trailingColCount = 5 + (showArtistColumn ? 1 : 0) + (effectiveShowAlbumColumn ? 1 : 0);

    const visibleColumns = useMemo<TrackColumnId[]>(() => {
        const cols: TrackColumnId[] = [];
        if (showGroupedArtwork) {
            cols.push('artwork');
        }
        cols.push('status', 'name', 'time');
        if (showArtistColumn) {
            cols.push('artist');
        }
        if (effectiveShowAlbumColumn) {
            cols.push('album');
        }
        cols.push('genre', 'plays');
        return cols;
    }, [showGroupedArtwork, showArtistColumn, effectiveShowAlbumColumn]);

    const { widths: colWidths, minTableWidth } = useMemo(
        () => computeColumnCssWidths(visibleColumns, columnSizes),
        [visibleColumns, columnSizes],
    );

    const resizeDragRef = useRef<{
        colId: TrackColumnId;
        startX: number;
        baseState: ColumnSizeState;
        startDynamicPx: Partial<Record<DynamicColumnId, number>>;
        visibleColumns: TrackColumnId[];
    } | null>(null);

    const handleResizeMove = useCallback((event: PointerEvent) => {
        const drag = resizeDragRef.current;
        if (!drag) {
            return;
        }
        const dx = event.clientX - drag.startX;
        const next = applyColumnResize(
            drag.baseState,
            drag.visibleColumns,
            drag.colId,
            dx,
            drag.startDynamicPx,
        );
        columnSizesRef.current = next;
        setColumnSizes(next);
    }, []);

    const handleResizeUp = useCallback(() => {
        if (!resizeDragRef.current) {
            return;
        }
        resizeDragRef.current = null;
        document.body.style.cursor = '';
        saveColumnSizes(columnSizesRef.current);
    }, []);

    useEffect(() => {
        window.addEventListener('pointermove', handleResizeMove);
        window.addEventListener('pointerup', handleResizeUp);
        window.addEventListener('pointercancel', handleResizeUp);
        return () => {
            window.removeEventListener('pointermove', handleResizeMove);
            window.removeEventListener('pointerup', handleResizeUp);
            window.removeEventListener('pointercancel', handleResizeUp);
        };
    }, [handleResizeMove, handleResizeUp]);

    const startColumnResize = (colId: TrackColumnId, event: ReactPointerEvent<HTMLSpanElement>) => {
        if (event.button !== 0 && event.pointerType === 'mouse') {
            return;
        }
        event.preventDefault();
        event.stopPropagation();

        const startDynamicPx: Partial<Record<DynamicColumnId, number>> = {};
        const nameEl = headerRefs.current.name;
        const artistEl = headerRefs.current.artist;
        if (nameEl) {
            startDynamicPx.name = nameEl.getBoundingClientRect().width;
        }
        if (artistEl) {
            startDynamicPx.artist = artistEl.getBoundingClientRect().width;
        }

        resizeDragRef.current = {
            colId,
            startX: event.clientX,
            baseState: {
                fixedPx: { ...columnSizesRef.current.fixedPx },
                dynamicWeights: { ...columnSizesRef.current.dynamicWeights },
            },
            startDynamicPx,
            visibleColumns,
        };
        document.body.style.cursor = 'col-resize';
    };

    const renderResizer = (colId: TrackColumnId, label: string) => (
        <span
            className={styles.colResizer}
            onPointerDown={(e) => startColumnResize(colId, e)}
            onClick={(e) => e.stopPropagation()}
            role="separator"
            aria-orientation="vertical"
            aria-label={`Resize ${label} column`}
        />
    );

    const handleContextMenu = (track: Track, event: ReactMouseEvent) => {
        setSelectedTrackId(track.id);
        onSelectTrack?.(track);
        openContextMenu(
            event,
            trackMenuItems(track, () => playTrack(track, sortedTracks)),
        );
    };

    const selectTrack = (track: Track) => {
        setSelectedTrackId(track.id);
        onSelectTrack?.(track);
    };

    // The one row in the tab order: the selection, or the top of the list without one
    const tabStopId = sortedTracks.some((track) => track.id === selectedTrackId)
        ? selectedTrackId
        : sortedTracks[0]?.id;

    const handleRowKeyDown = (track: Track, event: ReactKeyboardEvent<HTMLTableRowElement>) => {
        const scroller = bodyWrapRef.current;
        // Keys pressed on the links inside a row are theirs
        if (event.target !== event.currentTarget || !scroller) {
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            selectTrack(track);
            playTrack(track, sortedTracks);
            return;
        }
        const next = navigateList(event, sortedTracks.indexOf(track), sortedTracks.length, {
            pageSize: getPageSize(scroller, event.currentTarget),
        });
        if (next === null) {
            return;
        }
        const nextTrack = sortedTracks[next];
        const row = rowRefs.current.get(nextTrack.id);
        selectTrack(nextTrack);
        if (row) {
            focusItem(scroller, row);
        }
    };

    const typeAhead = useTypeAhead();
    // On the whole table, so that typing also works right after clicking a column header
    const handleTypeAhead = (event: ReactKeyboardEvent) => {
        const index = typeAhead(event, () =>
            sortedTracks.map((track) => columnText(track, sortField)),
        );
        if (index === null || index < 0) {
            return;
        }
        const track = sortedTracks[index];
        const row = rowRefs.current.get(track.id);
        selectTrack(track);
        if (row && bodyWrapRef.current) {
            focusItem(bodyWrapRef.current, row);
        }
    };

    // Rows are memoized, so they reach the current handlers through a ref that never changes
    const handlersRef = useRef<TrackRowHandlers>(null!);
    handlersRef.current = {
        select: selectTrack,
        play: (track) => {
            selectTrack(track);
            playTrack(track, sortedTracks);
        },
        openMenu: handleContextMenu,
        keyDown: handleRowKeyDown,
        openAlbumMenu: (group, event) =>
            openContextMenu(event, albumMenuItems(group.albumId, group.tracks)),
        playAlbum: (group) => playTrack(group.tracks[0], group.tracks),
    };

    const renderRow = (track: Track, artworkGroup?: AlbumTrackGroup) => (
        <TrackRow
            key={track.id}
            track={track}
            artworkGroup={artworkGroup}
            isSelected={selectedTrackId === track.id}
            isTabStop={tabStopId === track.id}
            playback={currentTrack?.id !== track.id ? null : state.isPlaying ? 'playing' : 'paused'}
            showNumber={showTrackNumber || showGroupedArtwork}
            showArtist={showArtistColumn}
            showAlbum={effectiveShowAlbumColumn}
            rowRefs={rowRefs}
            handlersRef={handlersRef}
        />
    );

    useEffect(() => {
        const bodyEl = bodyWrapRef.current;
        if (!bodyEl) {
            return;
        }
        const updateScrollbar = () => {
            const width = Math.max(0, bodyEl.offsetWidth - bodyEl.clientWidth);
            setScrollbarWidth((prev) => (prev === width ? prev : width));
        };
        updateScrollbar();
        if (typeof ResizeObserver === 'undefined') {
            return;
        }
        const observer = new ResizeObserver(updateScrollbar);
        observer.observe(bodyEl);
        return () => observer.disconnect();
    }, [sortedTracks.length, showGroupedArtwork]);

    const handleBodyScroll = useCallback(() => {
        if (headerWrapRef.current && bodyWrapRef.current) {
            headerWrapRef.current.scrollLeft = bodyWrapRef.current.scrollLeft;
        }
    }, []);

    if (tracks.length === 0) {
        return <div className={styles.emptyState}>{emptyMessage}</div>;
    }

    const colGroup = (
        <colgroup>
            {visibleColumns.map((colId) => (
                <col key={colId} style={{ width: colWidths[colId] }} />
            ))}
        </colgroup>
    );

    return (
        <div className={styles.tableContainer} onKeyDown={handleTypeAhead}>
            <div
                ref={headerWrapRef}
                className={styles.headerWrap}
                style={{ paddingRight: scrollbarWidth }}
            >
                <table className={styles.table} style={{ minWidth: minTableWidth }}>
                    {colGroup}
                    <thead>
                        <tr>
                            {showGroupedArtwork && (
                                <th
                                    ref={(el) => {
                                        headerRefs.current.artwork = el;
                                    }}
                                    className={`${styles.th} ${sortField === 'album' ? styles.thSorted : ''}`}
                                >
                                    <button
                                        type="button"
                                        className={styles.thBtn}
                                        onClick={() => handleSort('album')}
                                    >
                                        Album{renderSortArrow('album')}
                                    </button>
                                    {renderResizer('artwork', 'Album Cover')}
                                </th>
                            )}
                            <th
                                ref={(el) => {
                                    headerRefs.current.status = el;
                                }}
                                className={styles.th}
                            >
                                {showTrackNumber || showGroupedArtwork ? (
                                    <button
                                        type="button"
                                        className={`${styles.thBtn} ${styles.alignRight}`}
                                        onClick={() => handleSort('trackNumber')}
                                    >
                                        #{renderSortArrow('trackNumber')}
                                    </button>
                                ) : (
                                    <span className="sr-only">Status</span>
                                )}
                                {renderResizer('status', 'Status')}
                            </th>
                            <th
                                ref={(el) => {
                                    headerRefs.current.name = el;
                                }}
                                className={`${styles.th} ${sortField === 'title' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.thBtn}
                                    onClick={() => handleSort('title')}
                                >
                                    Name{renderSortArrow('title')}
                                </button>
                                {renderResizer('name', 'Name')}
                            </th>
                            <th
                                ref={(el) => {
                                    headerRefs.current.time = el;
                                }}
                                className={`${styles.th} ${sortField === 'duration' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={`${styles.thBtn} ${styles.alignRight}`}
                                    onClick={() => handleSort('duration')}
                                >
                                    Time{renderSortArrow('duration')}
                                </button>
                                {renderResizer('time', 'Time')}
                            </th>
                            {showArtistColumn && (
                                <th
                                    ref={(el) => {
                                        headerRefs.current.artist = el;
                                    }}
                                    className={`${styles.th} ${sortField === 'artist' ? styles.thSorted : ''}`}
                                >
                                    <button
                                        type="button"
                                        className={styles.thBtn}
                                        onClick={() => handleSort('artist')}
                                    >
                                        Artist{renderSortArrow('artist')}
                                    </button>
                                    {renderResizer('artist', 'Artist')}
                                </th>
                            )}
                            {effectiveShowAlbumColumn && (
                                <th
                                    ref={(el) => {
                                        headerRefs.current.album = el;
                                    }}
                                    className={`${styles.th} ${sortField === 'album' ? styles.thSorted : ''}`}
                                >
                                    <button
                                        type="button"
                                        className={styles.thBtn}
                                        onClick={() => handleSort('album')}
                                    >
                                        Album{renderSortArrow('album')}
                                    </button>
                                    {renderResizer('album', 'Album')}
                                </th>
                            )}
                            <th
                                ref={(el) => {
                                    headerRefs.current.genre = el;
                                }}
                                className={`${styles.th} ${sortField === 'genre' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.thBtn}
                                    onClick={() => handleSort('genre')}
                                >
                                    Genre{renderSortArrow('genre')}
                                </button>
                                {renderResizer('genre', 'Genre')}
                            </th>
                            <th
                                ref={(el) => {
                                    headerRefs.current.plays = el;
                                }}
                                className={`${styles.th} ${sortField === 'plays' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.thBtn}
                                    onClick={() => handleSort('plays')}
                                >
                                    Plays{renderSortArrow('plays')}
                                </button>
                                {renderResizer('plays', 'Plays')}
                            </th>
                        </tr>
                    </thead>
                </table>
            </div>

            <div ref={bodyWrapRef} className={styles.bodyWrap} onScroll={handleBodyScroll}>
                <table
                    key={showGroupedArtwork ? 'grouped' : 'flat'}
                    className={styles.table}
                    style={{ minWidth: minTableWidth }}
                >
                    {colGroup}
                    {showGroupedArtwork ? (
                        albumGroups.map((group) => (
                            <tbody key={group.key} className={styles.albumGroup}>
                                {group.tracks.map((track, idx) =>
                                    renderRow(track, idx === 0 ? group : undefined),
                                )}
                                <tr className={styles.albumSpacerRow} aria-hidden="true">
                                    <td colSpan={trailingColCount} />
                                </tr>
                            </tbody>
                        ))
                    ) : (
                        <tbody>{sortedTracks.map((track) => renderRow(track))}</tbody>
                    )}
                </table>
            </div>
        </div>
    );
}
