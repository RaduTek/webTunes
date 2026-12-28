import { useCallback, useEffect, useState } from 'react';
import { AlbumGrid } from '@/components/library/AlbumGrid';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { TrackTable } from '@/components/library/TrackTable';
import { useBusyCursor } from '@/hooks/useBusyCursor';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import type { Album, Track } from '@/types/media';

export function AlbumsPage() {
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { playTrack } = usePlayer();
    const { viewMode } = useViewMode();
    const [albums, setAlbums] = useState<Album[]>([]);
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    useBusyCursor(loading);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        const query = { search: searchQuery || undefined };
        Promise.all([provider.getAlbums(query), provider.getTracks(query)])
            .then(([loadedAlbums, loadedTracks]) => {
                if (cancelled) {
                    return;
                }
                setAlbums(loadedAlbums);
                setTracks(loadedTracks);
                const totalTracks = loadedAlbums.reduce((sum, album) => sum + album.trackCount, 0);
                const totalDuration = loadedAlbums.reduce(
                    (sum, album) => sum + album.durationSeconds,
                    0,
                );
                setStatusSummary({
                    trackCount: totalTracks,
                    totalDurationSeconds: totalDuration,
                    totalSizeBytes: 0,
                });
            })
            .catch((err: unknown) => {
                if (cancelled) {
                    return;
                }
                setError(err instanceof Error ? err.message : 'Failed to load albums.');
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [provider, searchQuery, setStatusSummary]);

    const handleQuickPlay = useCallback(
        async (album: Album) => {
            try {
                const detail = await provider.getAlbumDetail(album.id);
                if (detail.tracks.length > 0) {
                    playTrack(detail.tracks[0], detail.tracks);
                }
            } catch {
                // Ignore quick-play error; detail page surfaces errors if opened.
            }
        },
        [provider, playTrack],
    );

    if (loading) {
        return <div style={{ padding: 24, color: 'var(--wt-text-muted)' }}>Loading albums...</div>;
    }

    if (error) {
        return <div style={{ padding: 24, color: 'var(--wt-danger)' }}>{error}</div>;
    }

    const emptyMessage = searchQuery
        ? `No albums matching "${searchQuery}".`
        : 'No albums in this library.';

    if (viewMode === 'coverflow') {
        return <CoverFlowSplitView albums={albums} tracks={tracks} emptyMessage={emptyMessage} />;
    }

    if (viewMode === 'list') {
        return <TrackTable tracks={tracks} emptyMessage={emptyMessage} />;
    }

    return <AlbumGrid albums={albums} onQuickPlay={handleQuickPlay} emptyMessage={emptyMessage} />;
}
