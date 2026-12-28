import { memo, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayingSpeakerIcon } from '@/components/icons/ViewIcons';
import type { Track } from '@/types/media';
import { formatDuration } from '@/utils/format';
import { queueDragSource } from '@/utils/queueDrag';
import styles from './TrackTable.module.css';

export interface AlbumTrackGroup {
    key: string;
    albumId: string;
    album: string;
    artist: string;
    year: number | null;
    artworkUrl: string | null;
    tracks: Track[];
}

export interface TrackRowHandlers {
    select: (track: Track) => void;
    play: (track: Track) => void;
    openMenu: (track: Track, event: MouseEvent) => void;
    keyDown: (track: Track, event: KeyboardEvent<HTMLTableRowElement>) => void;
    openAlbumMenu: (group: AlbumTrackGroup, event: MouseEvent) => void;
    playAlbum: (group: AlbumTrackGroup) => void;
}

interface TrackRowProps {
    track: Track;
    /** Set on the first row of an album group, which carries the cover for all of them. */
    artworkGroup?: AlbumTrackGroup;
    /** Explicit odd-row stripe for virtualized flat lists where DOM position shifts. */
    isOdd?: boolean;
    isSelected: boolean;
    isTabStop: boolean;
    playback: 'playing' | 'paused' | null;
    showNumber: boolean;
    showArtist: boolean;
    showAlbum: boolean;
    rowRefs: RefObject<Map<string, HTMLTableRowElement>>;
    handlersRef: RefObject<TrackRowHandlers>;
}

/**
 * Memoized, as re-rendering every row of a large library takes longer than the interval of a
 * held arrow key.
 */
export const TrackRow = memo(function TrackRow({
    track,
    artworkGroup,
    isOdd = false,
    isSelected,
    isTabStop,
    playback,
    showNumber,
    showArtist,
    showAlbum,
    rowRefs,
    handlersRef,
}: TrackRowProps) {
    return (
        <tr
            ref={(node) => {
                if (node) {
                    rowRefs.current.set(track.id, node);
                } else {
                    rowRefs.current.delete(track.id);
                }
            }}
            className={`${styles.row} ${isOdd ? styles.rowOdd : ''} ${isSelected ? styles.selectedRow : ''}`}
            tabIndex={isTabStop ? 0 : -1}
            {...queueDragSource({ kind: 'tracks', tracks: [track] }, track.title)}
            aria-selected={isSelected}
            onKeyDown={(e) => handlersRef.current.keyDown(track, e)}
            onClick={() => handlersRef.current.select(track)}
            onContextMenu={(e) => handlersRef.current.openMenu(track, e)}
            onDoubleClick={() => handlersRef.current.play(track)}
        >
            {artworkGroup && <ArtworkCell group={artworkGroup} handlersRef={handlersRef} />}
            <td className={`${styles.td} ${styles.alignRight}`}>
                {playback ? (
                    <PlayingSpeakerIcon
                        className={`${styles.playingIcon} ${playback === 'playing' ? styles.playingActive : ''}`}
                    />
                ) : showNumber && track.trackNumber > 0 ? (
                    <span className={styles.mutedNum}>{track.trackNumber}</span>
                ) : null}
            </td>
            <td className={styles.td} title={track.title}>
                {track.title}
            </td>
            <td className={`${styles.td} ${styles.alignRight}`}>
                {formatDuration(track.durationSeconds)}
            </td>
            {showArtist && (
                <td className={styles.td} title={track.artist}>
                    {track.artist}
                </td>
            )}
            {showAlbum && (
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
        </tr>
    );
});

const ArtworkCell = memo(function ArtworkCell({
    group,
    handlersRef,
}: {
    group: AlbumTrackGroup;
    handlersRef: RefObject<TrackRowHandlers>;
}) {
    return (
        <td
            rowSpan={group.tracks.length + 1}
            className={styles.artworkCell}
            {...queueDragSource(
                { kind: 'album', albumId: group.albumId, tracks: group.tracks },
                group.album,
            )}
            onContextMenu={(event) => handlersRef.current.openAlbumMenu(group, event)}
        >
            <div className={styles.artworkCard}>
                <div
                    className={styles.artworkBox}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        handlersRef.current.playAlbum(group);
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
                        <div className={styles.artworkPlaceholder}>
                            <MusicNoteIcon width="32" height="32" />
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
                    <div className={styles.artworkAlbumTitle} title={group.album}>
                        {group.album}
                    </div>
                )}
                <div className={styles.artworkAlbumArtist} title={group.artist}>
                    {group.artist}
                    {group.year ? ` • ${group.year}` : ''}
                </div>
            </div>
        </td>
    );
});
