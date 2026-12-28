import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { ChevronLeftIcon } from '@/components/icons/ViewIcons';
import { TrackTable } from '@/components/library/TrackTable';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useBusyCursor } from '@/hooks/useBusyCursor';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Album, Track } from '@/types/media';
import { formatTotalDuration, summarizeTracks } from '@/utils/format';
import { queueDragSource } from '@/utils/queueDrag';
import styles from './AlbumDetailPage.module.css';

export function AlbumDetailPage() {
    const { albumId } = useParams<{ albumId: string }>();
    const { provider, setStatusSummary } = useSource();
    const { playTrack } = usePlayer();
    const openContextMenu = useContextMenu();
    const albumMenuItems = useAlbumMenuItems();
    const [album, setAlbum] = useState<Album | null>(null);
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    useBusyCursor(loading);

    useEffect(() => {
        if (!albumId) {
            return;
        }
        let cancelled = false;
        setLoading(true);
        setError(null);

        provider
            .getAlbumDetail(decodeURIComponent(albumId))
            .then((result) => {
                if (cancelled) {
                    return;
                }
                setAlbum(result.album);
                setTracks(result.tracks);
                setStatusSummary(summarizeTracks(result.tracks));
            })
            .catch((err: unknown) => {
                if (cancelled) {
                    return;
                }
                setError(err instanceof Error ? err.message : 'Failed to load album.');
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [albumId, provider, setStatusSummary]);

    if (loading) {
        return <div className={styles.statusMsg}>Loading album...</div>;
    }

    if (error || !album) {
        return <div className={styles.errorMsg}>{error || 'Album not found.'}</div>;
    }

    const totalDuration = tracks.reduce((sum, item) => sum + item.durationSeconds, 0);

    return (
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

            <TrackTable tracks={tracks} showAlbumColumn={false} showTrackNumber />
        </div>
    );
}
