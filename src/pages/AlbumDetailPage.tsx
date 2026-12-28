import { useCallback, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { ChevronLeftIcon } from '@/components/icons/ViewIcons';
import { LoadingArea } from '@/components/library/LoadingArea';
import { TrackTable } from '@/components/library/TrackTable';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { usePlayerActions } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { formatTotalDuration, summarizeTracks } from '@/utils/format';
import { queueDragSource } from '@/utils/queueDrag';
import styles from './AlbumDetailPage.module.css';

export function AlbumDetailPage() {
    const { albumId } = useParams<{ albumId: string }>();
    const { provider, setStatusSummary } = useSource();
    const { playTrack } = usePlayerActions();
    const openContextMenu = useContextMenu();
    const albumMenuItems = useAlbumMenuItems();

    const load = useCallback(
        () => provider.getAlbumDetail(decodeURIComponent(albumId!)),
        [provider, albumId],
    );
    const { data, loading, error } = useLibraryLoad(albumId ? load : null, 'Failed to load album.');

    useEffect(() => {
        if (data) {
            setStatusSummary(summarizeTracks(data.tracks));
        }
    }, [data, setStatusSummary]);

    if (error) {
        return <div className={styles.errorMsg}>{error}</div>;
    }

    if (!data) {
        return null;
    }

    const { album, tracks } = data;
    const totalDuration = tracks.reduce((sum, item) => sum + item.durationSeconds, 0);

    return (
        <LoadingArea loading={loading}>
            <div className={styles.page}>
                <div className={styles.header}>
                    <Link to="/music/albums" className={styles.backLink}>
                        <ChevronLeftIcon />
                        <span>Albums</span>
                    </Link>

                    <div
                        className={styles.hero}
                        onContextMenu={(event) =>
                            openContextMenu(event, albumMenuItems(album.id, tracks))
                        }
                    >
                        <div
                            className={styles.coverWrap}
                            {...queueDragSource(
                                { kind: 'album', albumId: album.id, tracks },
                                album.title,
                            )}
                        >
                            {album.artworkUrl ? (
                                <img
                                    src={album.artworkUrl}
                                    alt={album.title}
                                    className={styles.cover}
                                />
                            ) : (
                                <div className={styles.coverPlaceholder}>
                                    <MusicNoteIcon width="40" height="40" />
                                </div>
                            )}
                        </div>

                        <div className={styles.meta}>
                            <h1 className={styles.title}>{album.title}</h1>
                            <div className={styles.artist}>
                                {album.artistId ? (
                                    <Link
                                        to={`/music/artists/${encodeURIComponent(album.artistId)}`}
                                        className={styles.artistLink}
                                    >
                                        {album.artist}
                                    </Link>
                                ) : (
                                    album.artist
                                )}
                            </div>
                            <div className={styles.submeta}>
                                {[
                                    album.genre,
                                    album.year ? String(album.year) : '',
                                    `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}`,
                                    formatTotalDuration(totalDuration),
                                ]
                                    .filter(Boolean)
                                    .join(' • ')}
                            </div>

                            <div className={styles.actions}>
                                <button
                                    type="button"
                                    className={styles.playAllBtn}
                                    onClick={() => {
                                        if (tracks.length > 0) {
                                            playTrack(tracks[0], tracks);
                                        }
                                    }}
                                    disabled={tracks.length === 0}
                                >
                                    <PlayIcon width="12" height="12" />
                                    <span>Play Album</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <TrackTable
                    key={album.id}
                    tracks={tracks}
                    showAlbumColumn={false}
                    showTrackNumber
                />
            </div>
        </LoadingArea>
    );
}
