import { useMemo, useState } from 'react';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import { usePlayer } from '@/state/PlayerContext';
import type { Track } from '@/types/media';
import type { SortDirection, SortField } from '@/types/source';
import { formatDuration } from '@/utils/format';
import styles from './TrackTable.module.css';

interface TrackTableProps {
    tracks: Track[];
    showAlbumColumn?: boolean;
    showArtistColumn?: boolean;
    showTrackNumber?: boolean;
    emptyMessage?: string;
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
    emptyMessage = 'No songs found.',
}: TrackTableProps) {
    const { currentTrack, state, playTrack } = usePlayer();
    const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
    const [sortField, setSortField] = useState<SortField>(
        showTrackNumber ? 'trackNumber' : 'artist',
    );
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

    const sortedTracks = useMemo(() => {
        return [...tracks].sort((a, b) => compareTracks(a, b, sortField, sortDirection));
    }, [tracks, sortField, sortDirection]);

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

    if (tracks.length === 0) {
        return <div className={styles.emptyState}>{emptyMessage}</div>;
    }

    return (
        <div className={styles.tableWrap}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th className={`${styles.th} ${styles.colStatus}`}>
                            {showTrackNumber ? (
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
                        </th>
                        <th
                            className={`${styles.th} ${styles.colName} ${sortField === 'title' ? styles.thSorted : ''}`}
                        >
                            <button
                                type="button"
                                className={styles.thBtn}
                                onClick={() => handleSort('title')}
                            >
                                Name{renderSortArrow('title')}
                            </button>
                        </th>
                        <th
                            className={`${styles.th} ${styles.colTime} ${sortField === 'duration' ? styles.thSorted : ''}`}
                        >
                            <button
                                type="button"
                                className={`${styles.thBtn} ${styles.alignRight}`}
                                onClick={() => handleSort('duration')}
                            >
                                Time{renderSortArrow('duration')}
                            </button>
                        </th>
                        {showArtistColumn && (
                            <th
                                className={`${styles.th} ${styles.colArtist} ${sortField === 'artist' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.thBtn}
                                    onClick={() => handleSort('artist')}
                                >
                                    Artist{renderSortArrow('artist')}
                                </button>
                            </th>
                        )}
                        {showAlbumColumn && (
                            <th
                                className={`${styles.th} ${styles.colAlbum} ${sortField === 'album' ? styles.thSorted : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.thBtn}
                                    onClick={() => handleSort('album')}
                                >
                                    Album{renderSortArrow('album')}
                                </button>
                            </th>
                        )}
                        <th
                            className={`${styles.th} ${styles.colGenre} ${sortField === 'genre' ? styles.thSorted : ''}`}
                        >
                            <button
                                type="button"
                                className={styles.thBtn}
                                onClick={() => handleSort('genre')}
                            >
                                Genre{renderSortArrow('genre')}
                            </button>
                        </th>
                        <th
                            className={`${styles.th} ${styles.colPlays} ${sortField === 'plays' ? styles.thSorted : ''}`}
                        >
                            <button
                                type="button"
                                className={`${styles.thBtn} ${styles.alignRight}`}
                                onClick={() => handleSort('plays')}
                            >
                                Plays{renderSortArrow('plays')}
                            </button>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {sortedTracks.map((track) => {
                        const isPlayingTrack = currentTrack?.id === track.id;
                        const isSelected = selectedTrackId === track.id;
                        return (
                            <tr
                                key={track.id}
                                className={`${styles.row} ${isSelected ? styles.selectedRow : ''}`}
                                onClick={() => setSelectedTrackId(track.id)}
                                onDoubleClick={() => playTrack(track, sortedTracks)}
                            >
                                <td
                                    className={`${styles.td} ${styles.colStatus} ${styles.alignRight}`}
                                >
                                    {isPlayingTrack ? (
                                        <PlayingSpeakerIcon
                                            className={`${styles.playingIcon} ${state.isPlaying ? styles.playingActive : ''}`}
                                        />
                                    ) : showTrackNumber && track.trackNumber > 0 ? (
                                        <span className={styles.mutedNum}>{track.trackNumber}</span>
                                    ) : null}
                                </td>
                                <td
                                    className={`${styles.td} ${styles.colName}`}
                                    title={track.title}
                                >
                                    {track.title}
                                </td>
                                <td
                                    className={`${styles.td} ${styles.colTime} ${styles.alignRight}`}
                                >
                                    {formatDuration(track.durationSeconds)}
                                </td>
                                {showArtistColumn && (
                                    <td
                                        className={`${styles.td} ${styles.colArtist}`}
                                        title={track.artist}
                                    >
                                        {track.artist}
                                    </td>
                                )}
                                {showAlbumColumn && (
                                    <td
                                        className={`${styles.td} ${styles.colAlbum}`}
                                        title={track.album}
                                    >
                                        {track.album}
                                    </td>
                                )}
                                <td
                                    className={`${styles.td} ${styles.colGenre}`}
                                    title={track.genre}
                                >
                                    {track.genre}
                                </td>
                                <td
                                    className={`${styles.td} ${styles.colPlays} ${styles.alignRight}`}
                                >
                                    {track.playCount > 0 ? track.playCount : ''}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
