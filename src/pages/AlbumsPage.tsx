import { useCallback, useEffect, useState } from 'react';
import { AlbumGrid } from '@/components/library/AlbumGrid';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Album } from '@/types/media';

export function AlbumsPage() {
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { playTrack } = usePlayer();
    const [albums, setAlbums] = useState<Album[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        provider
            .getAlbums({ search: searchQuery || undefined })
            .then((loaded) => {
                if (cancelled) {
                    return;
                }
                setAlbums(loaded);
                const totalTracks = loaded.reduce((sum, album) => sum + album.trackCount, 0);
                const totalDuration = loaded.reduce((sum, album) => sum + album.durationSeconds, 0);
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

    return (
        <AlbumGrid
            albums={albums}
            onQuickPlay={handleQuickPlay}
            emptyMessage={
                searchQuery ? `No albums matching "${searchQuery}".` : 'No albums in this library.'
            }
        />
    );
}
