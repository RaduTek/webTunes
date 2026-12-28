import { useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { ListPane } from '@/components/library/ListPane';
import { LoadingArea } from '@/components/library/LoadingArea';
import { TrackTable } from '@/components/library/TrackTable';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import { summarizeTracks } from '@/utils/format';
import styles from './GenresPage.module.css';

export function GenresPage() {
    const { genreName } = useParams<{ genreName?: string }>();
    const navigate = useNavigate();
    const { provider, setStatusSummary } = useSource();
    const { viewMode } = useViewMode();

    const activeGenre = genreName ? decodeURIComponent(genreName) : null;

    const loadList = useCallback(async () => {
        const loaded = await provider.getGenres();
        return loaded.filter((genre) => genre.trackCount > 0);
    }, [provider]);
    const list = useLibraryLoad(loadList, 'Failed to load genres.');
    const genres = list.data ?? [];

    useEffect(() => {
        if (!list.loading && !genreName && list.data && list.data.length > 0) {
            navigate(`/music/genres/${encodeURIComponent(list.data[0].name)}`, { replace: true });
        }
    }, [list.loading, list.data, genreName, navigate]);

    const loadTracks = useCallback(
        async () => ({
            genre: activeGenre!,
            tracks: await provider.getTracks({ genre: activeGenre! }),
        }),
        [provider, activeGenre],
    );
    const { data, loading } = useLibraryLoad(
        activeGenre ? loadTracks : null,
        'Failed to load tracks.',
    );

    useEffect(() => {
        if (data) {
            setStatusSummary(summarizeTracks(data.tracks));
        }
    }, [data, setStatusSummary]);

    const tracks = data?.tracks ?? [];
    const emptyMessage = data
        ? `No tracks found in genre "${data.genre}".`
        : 'Select a genre to browse tracks.';

    return (
        <div className={styles.splitView}>
            <ListPane
                title="Genres"
                items={genres.map((genre) => ({
                    id: genre.name,
                    label: genre.name,
                    count: genre.trackCount,
                    to: `/music/genres/${encodeURIComponent(genre.name)}`,
                }))}
                selectedId={activeGenre}
                loading={list.loading}
                emptyMessage="No genres found."
            />

            <div className={styles.tracksPane}>
                <LoadingArea loading={loading}>
                    {loading && !data ? null : viewMode === 'coverflow' ? (
                        <CoverFlowSplitView
                            key={data?.genre}
                            tracks={tracks}
                            emptyMessage={emptyMessage}
                        />
                    ) : (
                        <TrackTable
                            key={data?.genre}
                            tracks={tracks}
                            albumArtList={viewMode === 'grid'}
                            emptyMessage={emptyMessage}
                        />
                    )}
                </LoadingArea>
            </div>
        </div>
    );
}
