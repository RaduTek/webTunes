import { useCallback, useEffect } from 'react';
import { AlbumGrid } from '@/components/library/AlbumGrid';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { LoadingArea } from '@/components/library/LoadingArea';
import { TrackTable } from '@/components/library/TrackTable';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { usePlayerActions } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import type { Album } from '@/types/media';

export function AlbumsPage() {
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { playTrack } = usePlayerActions();
    const { viewMode } = useViewMode();
    const search = useDebouncedSearch(searchQuery);

    const load = useCallback(async () => {
        const query = { search: search || undefined };
        const [albums, tracks] = await Promise.all([
            provider.getAlbums(query),
            provider.getTracks(query),
        ]);
        return { search, albums, tracks };
    }, [provider, search]);
    const { data, loading, error } = useLibraryLoad(load, 'Failed to load albums.');

    useEffect(() => {
        if (!data) {
            return;
        }
        setStatusSummary({
            trackCount: data.albums.reduce((sum, album) => sum + album.trackCount, 0),
            totalDurationSeconds: data.albums.reduce(
                (sum, album) => sum + album.durationSeconds,
                0,
            ),
            totalSizeBytes: 0,
        });
    }, [data, setStatusSummary]);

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

    if (error) {
        return <div style={{ padding: 24, color: 'var(--wt-danger)' }}>{error}</div>;
    }

    const emptyMessage = data?.search
        ? `No albums matching "${data.search}".`
        : 'No albums in this library.';

    return (
        <LoadingArea loading={loading}>
            {!data ? null : viewMode === 'coverflow' ? (
                <CoverFlowSplitView
                    albums={data.albums}
                    tracks={data.tracks}
                    emptyMessage={emptyMessage}
                />
            ) : viewMode === 'list' ? (
                <TrackTable tracks={data.tracks} emptyMessage={emptyMessage} />
            ) : (
                <AlbumGrid
                    albums={data.albums}
                    onQuickPlay={handleQuickPlay}
                    emptyMessage={emptyMessage}
                />
            )}
        </LoadingArea>
    );
}
