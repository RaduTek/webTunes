import { useCallback, useEffect } from 'react';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { LoadingArea } from '@/components/library/LoadingArea';
import { TrackTable } from '@/components/library/TrackTable';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import { summarizeTracks } from '@/utils/format';

export function SongsPage() {
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { viewMode } = useViewMode();
    const search = useDebouncedSearch(searchQuery);

    const load = useCallback(
        async () => ({ search, tracks: await provider.getTracks({ search: search || undefined }) }),
        [provider, search],
    );
    const { data, loading, error } = useLibraryLoad(load, 'Failed to load songs.');

    useEffect(() => {
        if (data) {
            setStatusSummary(summarizeTracks(data.tracks));
        }
    }, [data, setStatusSummary]);

    if (error) {
        return <div style={{ padding: 24, color: 'var(--wt-danger)' }}>{error}</div>;
    }

    const emptyMessage = data?.search
        ? `No songs matching "${data.search}".`
        : 'This library does not contain any songs yet.';

    return (
        <LoadingArea loading={loading}>
            {!data ? null : viewMode === 'coverflow' ? (
                <CoverFlowSplitView tracks={data.tracks} emptyMessage={emptyMessage} />
            ) : (
                <TrackTable
                    tracks={data.tracks}
                    albumArtList={viewMode === 'grid'}
                    emptyMessage={emptyMessage}
                />
            )}
        </LoadingArea>
    );
}
