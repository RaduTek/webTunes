import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useTrackMenuItems } from '@/components/menu/useTrackMenuItems';
import { usePlayer } from '@/state/PlayerContext';
import type { Track } from '@/types/media';
import type { SortDirection, SortField } from '@/types/source';
import { formatDuration } from '@/utils/format';
import {
    applyColumnResize,
    computeColumnCssWidths,
    loadColumnSizes,
    saveColumnSizes,
    type ColumnSizeState,
    type DynamicColumnId,
    type TrackColumnId,
} from './tableColumnSizing';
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

interface AlbumTrackGroup {
    key: string;
    albumId: string;
    album: string;
    artist: string;
    year: number | null;
    artworkUrl: string | null;
    tracks: Track[];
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
    const prevAlbumArtListRef = useRef(albumArtList);

    useEffect(() => {
        if (albumArtList && !prevAlbumArtListRef.current && sortField !== 'album') {
            setSortField('album');
            setSortDirection('asc');
        }
        prevAlbumArtListRef.current = albumArtList;
    }, [albumArtList, sortField]);

    const sortedTracks = useMemo(() => {
        return [...tracks].sort((a, b) => compareTracks(a, b, sortField, sortDirection));
    }, [tracks, sortField, sortDirection]);

    const showGroupedArtwork = albumArtList && (sortField === 'album' || sortField === 'artist');

    const albumGroups = useMemo<AlbumTrackGroup[]>(() => {
        if (!showGroupedArtwork) {
            return [];
        }
        const groups: AlbumTrackGroup[] = [];
        for (const track of sortedTracks) {
            const key = track.albumId || `${track.albumArtist || track.artist}::${track.album}`;
            const last = groups[groups.length - 1];
            if (last && last.key === key) {
                last.tracks.push(track);
                if (!last.artworkUrl && track.artworkUrl) {
                    last.artworkUrl = track.artworkUrl;
                }
            } else {
                groups.push({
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
        return groups;
    }, [showGroupedArtwork, sortedTracks]);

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
        row?.scrollIntoView?.({ block: 'nearest' });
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

    const renderTrackCells = (track: Track, isPlayingTrack: boolean) => (
        <>
            <td className={`${styles.td} ${styles.alignRight}`}>
                {isPlayingTrack ? (
                    <PlayingSpeakerIcon
                        className={`${styles.playingIcon} ${state.isPlaying ? styles.playingActive : ''}`}
                    />
                ) : (showTrackNumber || showGroupedArtwork) && track.trackNumber > 0 ? (
                    <span className={styles.mutedNum}>{track.trackNumber}</span>
                ) : null}
            </td>
            <td className={styles.td} title={track.title}>
                {track.title}
            </td>
            <td className={`${styles.td} ${styles.alignRight}`}>
                {formatDuration(track.durationSeconds)}
            </td>
            {showArtistColumn && (
                <td className={styles.td} title={track.artist}>
                    {track.artist}
                </td>
            )}
            {effectiveShowAlbumColumn && (
                <td className={styles.td} title={track.album}>
                    {track.album}
                </td>
            )}
            <td className={styles.td} title={track.genre}>
                {track.genre}
            </td>
            <td className={`${styles.td} ${styles.alignRight}`}>
                {track.playCount > 0 ? track.playCount : ''}
            </td>
        </>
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
        <div className={styles.tableContainer}>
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
                                {group.tracks.map((track, idx) => {
                                    const isPlayingTrack = currentTrack?.id === track.id;
                                    const isSelected = selectedTrackId === track.id;
                                    return (
                                        <tr
                                            key={track.id}
                                            ref={(node) => {
                                                if (node) {
                                                    rowRefs.current.set(track.id, node);
                                                } else {
                                                    rowRefs.current.delete(track.id);
                                                }
                                            }}
                                            className={`${styles.row} ${isSelected ? styles.selectedRow : ''}`}
                                            onClick={() => {
                                                setSelectedTrackId(track.id);
                                                onSelectTrack?.(track);
                                            }}
                                            onContextMenu={(e) => handleContextMenu(track, e)}
                                            onDoubleClick={() => {
                                                setSelectedTrackId(track.id);
                                                onSelectTrack?.(track);
                                                playTrack(track, sortedTracks);
                                            }}
                                        >
                                            {idx === 0 && (
                                                <td
                                                    rowSpan={group.tracks.length + 1}
                                                    className={styles.artworkCell}
                                                    onContextMenu={(event) =>
                                                        openContextMenu(
                                                            event,
                                                            albumMenuItems(
                                                                group.albumId,
                                                                group.tracks,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    <div className={styles.artworkCard}>
                                                        <div
                                                            className={styles.artworkBox}
                                                            onDoubleClick={(e) => {
                                                                e.stopPropagation();
                                                                if (group.tracks.length > 0) {
                                                                    playTrack(
                                                                        group.tracks[0],
                                                                        group.tracks,
                                                                    );
                                                                }
                                                            }}
                                                            title={`Double-click to play ${group.album}`}
                                                        >
                                                            {group.artworkUrl ? (
                                                                <img
                                                                    src={group.artworkUrl}
                                                                    alt={`${group.album} cover`}
                                                                    className={styles.artworkImg}
                                                                    loading="lazy"
                                                                />
                                                            ) : (
                                                                <div
                                                                    className={
                                                                        styles.artworkPlaceholder
                                                                    }
                                                                >
                                                                    <MusicNoteIcon
                                                                        width="32"
                                                                        height="32"
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                        {group.albumId ? (
                                                            <Link
                                                                to={`/music/albums/${encodeURIComponent(group.albumId)}`}
                                                                className={styles.artworkAlbumTitle}
                                                                title={group.album}
                                                            >
                                                                {group.album}
                                                            </Link>
                                                        ) : (
                                                            <div
                                                                className={styles.artworkAlbumTitle}
                                                                title={group.album}
                                                            >
                                                                {group.album}
                                                            </div>
                                                        )}
                                                        <div
                                                            className={styles.artworkAlbumArtist}
                                                            title={group.artist}
                                                        >
                                                            {group.artist}
                                                            {group.year ? ` • ${group.year}` : ''}
                                                        </div>
                                                    </div>
                                                </td>
                                            )}
                                            {renderTrackCells(track, isPlayingTrack)}
                                        </tr>
                                    );
                                })}
                                <tr className={styles.albumSpacerRow} aria-hidden="true">
                                    <td colSpan={trailingColCount} />
                                </tr>
                            </tbody>
                        ))
                    ) : (
                        <tbody>
                            {sortedTracks.map((track) => {
                                const isPlayingTrack = currentTrack?.id === track.id;
                                const isSelected = selectedTrackId === track.id;
                                return (
                                    <tr
                                        key={track.id}
                                        ref={(node) => {
                                            if (node) {
                                                rowRefs.current.set(track.id, node);
                                            } else {
                                                rowRefs.current.delete(track.id);
                                            }
                                        }}
                                        className={`${styles.row} ${isSelected ? styles.selectedRow : ''}`}
                                        onClick={() => {
                                            setSelectedTrackId(track.id);
                                            onSelectTrack?.(track);
                                        }}
                                        onContextMenu={(e) => handleContextMenu(track, e)}
                                        onDoubleClick={() => {
                                            setSelectedTrackId(track.id);
                                            onSelectTrack?.(track);
                                            playTrack(track, sortedTracks);
                                        }}
                                    >
                                        {renderTrackCells(track, isPlayingTrack)}
                                    </tr>
                                );
                            })}
                        </tbody>
                    )}
                </table>
            </div>
        </div>
    );
}
