import { useEffect, useState } from 'react';
import { TrackTable } from '@/components/library/TrackTable';
import { useSource } from '@/state/SourceContext';
import type { Track } from '@/types/media';
import { summarizeTracks } from '@/utils/format';

export function SongsPage() {
    const { provider, searchQuery, setStatusSummary } = useSource();
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        provider
            .getTracks({ search: searchQuery || undefined })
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
                setError(err instanceof Error ? err.message : 'Failed to load songs.');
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

    if (loading) {
        return <div style={{ padding: 24, color: 'var(--wt-text-muted)' }}>Loading songs...</div>;
    }

    if (error) {
        return <div style={{ padding: 24, color: 'var(--wt-danger)' }}>{error}</div>;
    }

    return (
        <TrackTable
            tracks={tracks}
            emptyMessage={
                searchQuery
                    ? `No songs matching "${searchQuery}".`
                    : 'This library does not contain any songs yet.'
            }
        />
    );
}
