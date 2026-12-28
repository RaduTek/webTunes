import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { TrackTable } from '@/components/library/TrackTable';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import type { Genre, Track } from '@/types/media';
import { summarizeTracks } from '@/utils/format';
import styles from './GenresPage.module.css';

export function GenresPage() {
    const { genreName } = useParams<{ genreName?: string }>();
    const navigate = useNavigate();
    const { provider, setStatusSummary } = useSource();
    const { viewMode } = useViewMode();

    const [genres, setGenres] = useState<Genre[]>([]);
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loadingGenres, setLoadingGenres] = useState(true);
    const [loadingTracks, setLoadingTracks] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setLoadingGenres(true);

        provider
            .getGenres()
            .then((loaded) => {
                if (cancelled) {
                    return;
                }
                setGenres(loaded.filter((genre) => genre.trackCount > 0));
            })
            .catch(() => {
                if (!cancelled) {
                    setGenres([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingGenres(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [provider]);

    useEffect(() => {
        if (!loadingGenres && !genreName && genres.length > 0) {
            navigate(`/music/genres/${encodeURIComponent(genres[0].name)}`, { replace: true });
        }
    }, [loadingGenres, genres, genreName, navigate]);

    useEffect(() => {
        if (!genreName) {
            setTracks([]);
            return;
        }
        let cancelled = false;
        setLoadingTracks(true);
        const decoded = decodeURIComponent(genreName);

        provider
            .getTracks({ genre: decoded })
            .then((loaded) => {
                if (cancelled) {
                    return;
                }
                setTracks(loaded);
                setStatusSummary(summarizeTracks(loaded));
            })
            .catch(() => {
                if (!cancelled) {
                    setTracks([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingTracks(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [genreName, provider, setStatusSummary]);

    const activeGenre = genreName ? decodeURIComponent(genreName) : null;

    return (
        <div className={styles.splitView}>
            <div className={styles.genrePane}>
                <div className={styles.paneHeader}>Genres ({genres.length})</div>
                {loadingGenres ? (
                    <div className={styles.hint}>Loading genres...</div>
                ) : genres.length === 0 ? (
                    <div className={styles.hint}>No genres found.</div>
                ) : (
                    <ul className={styles.genreList}>
                        {genres.map((genre) => {
                            const isSelected = activeGenre === genre.name;
                            return (
                                <li key={genre.name}>
                                    <Link
                                        to={`/music/genres/${encodeURIComponent(genre.name)}`}
                                        className={`${styles.genreItem} ${isSelected ? styles.genreSelected : ''}`}
                                    >
                                        <span className={styles.genreName}>{genre.name}</span>
                                        <span className={styles.genreCount}>
                                            {genre.trackCount}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div className={styles.tracksPane}>
                {loadingTracks ? (
                    <div className={styles.hint}>Loading tracks...</div>
                ) : viewMode === 'coverflow' ? (
                    <CoverFlowSplitView
                        tracks={tracks}
                        emptyMessage={
                            activeGenre
                                ? `No tracks found in genre "${activeGenre}".`
                                : 'Select a genre to browse tracks.'
                        }
                    />
                ) : (
                    <TrackTable
                        tracks={tracks}
                        albumArtList={viewMode === 'grid'}
                        emptyMessage={
                            activeGenre
                                ? `No tracks found in genre "${activeGenre}".`
                                : 'Select a genre to browse tracks.'
                        }
                    />
                )}
            </div>
        </div>
    );
}
