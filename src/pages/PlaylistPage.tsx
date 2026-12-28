import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { TrackTable } from '@/components/library/TrackTable';
import { useBusyCursor } from '@/hooks/useBusyCursor';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import type { Track } from '@/types/media';
import { summarizeTracks } from '@/utils/format';
import styles from './PlaylistPage.module.css';

export function PlaylistPage() {
    const { playlistId } = useParams<{ playlistId: string }>();
    const { provider, playlists, setStatusSummary } = useSource();
    const { playTrack } = usePlayer();
    const { viewMode } = useViewMode();

    const [tracks, setTracks] = useState<Track[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    useBusyCursor(loading);

    const decodedId = playlistId ? decodeURIComponent(playlistId) : '';
    const playlist = playlists.find((item) => item.id === decodedId);

    useEffect(() => {
        if (!decodedId) {
            return;
        }
        let cancelled = false;
        setLoading(true);
        setError(null);

        provider
            .getPlaylistTracks(decodedId)
            .then((loaded) => {
                if (cancelled) {
                    return;
                }
                setTracks(loaded);
                setStatusSummary(summarizeTracks(loaded));
            })
            .catch((err: unknown) => {
                if (cancelled) {
                    return;
                }
                setError(err instanceof Error ? err.message : 'Failed to load playlist.');
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [decodedId, provider, setStatusSummary]);

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>{playlist?.name || 'Playlist'}</h1>
                    {playlist?.description && (
                        <p className={styles.description}>{playlist.description}</p>
                    )}
                </div>
                <button
                    type="button"
                    className={styles.playBtn}
                    onClick={() => {
                        if (tracks.length > 0) {
                            playTrack(tracks[0], tracks);
                        }
                    }}
                    disabled={tracks.length === 0}
                >
                    <PlayIcon width="12" height="12" />
                    <span>Play Playlist</span>
                </button>
            </div>

            {loading ? (
                <div className={styles.status}>Loading playlist tracks...</div>
            ) : error ? (
                <div className={styles.error}>{error}</div>
            ) : viewMode === 'coverflow' ? (
                <CoverFlowSplitView tracks={tracks} emptyMessage="This playlist is empty." />
            ) : (
                <TrackTable
                    tracks={tracks}
                    albumArtList={viewMode === 'grid'}
                    emptyMessage="This playlist is empty."
                />
            )}
        </div>
    );
}
