import { Fragment, useCallback, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { ListPane } from '@/components/library/ListPane';
import { LoadingArea } from '@/components/library/LoadingArea';
import { TrackTable } from '@/components/library/TrackTable';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { useLibraryLoad } from '@/hooks/useLibraryLoad';
import { usePlayerActions } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import { summarizeTracks } from '@/utils/format';
import { queueDragSource } from '@/utils/queueDrag';
import styles from './ArtistsPage.module.css';

export function ArtistsPage() {
    const { artistId } = useParams<{ artistId?: string }>();
    const navigate = useNavigate();
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { playTrack } = usePlayerActions();
    const openContextMenu = useContextMenu();
    const albumMenuItems = useAlbumMenuItems();
    const { viewMode } = useViewMode();

    const search = useDebouncedSearch(searchQuery);
    const decodedArtistId = artistId ? decodeURIComponent(artistId) : null;

    const loadList = useCallback(async () => {
        const loaded = await provider.getArtists({ search: search || undefined });
        return loaded.filter((artist) => artist.trackCount > 0);
    }, [provider, search]);
    const list = useLibraryLoad(loadList, 'Failed to load artists.');
    const artists = list.data ?? [];

    useEffect(() => {
        if (!list.loading && !artistId && list.data && list.data.length > 0) {
            navigate(`/music/artists/${encodeURIComponent(list.data[0].id)}`, { replace: true });
        }
    }, [list.loading, list.data, artistId, navigate]);

    const loadDetail = useCallback(
        () => provider.getArtistDetail(decodedArtistId!),
        [provider, decodedArtistId],
    );
    const detail = useLibraryLoad(decodedArtistId ? loadDetail : null, 'Failed to load artist.');
    const selectedArtist = detail.data?.artist;
    const albums = detail.data?.albums ?? [];
    const tracks = detail.data?.tracks ?? [];

    useEffect(() => {
        if (detail.data) {
            setStatusSummary(summarizeTracks(detail.data.tracks));
        }
    }, [detail.data, setStatusSummary]);

    return (
        <div className={styles.splitView}>
            <ListPane
                title="Artists"
                items={artists.map((artist) => ({
                    id: artist.id,
                    label: artist.name,
                    count: artist.albumCount,
                    to: `/music/artists/${encodeURIComponent(artist.id)}`,
                }))}
                selectedId={decodedArtistId}
                loading={list.loading}
                emptyMessage="No artists found."
            />

            <div className={styles.detailPane}>
                <LoadingArea loading={detail.loading}>
                    {!selectedArtist ? (
                        !detail.loading && (
                            <div className={styles.hint}>
                                Select an artist to view albums and songs.
                            </div>
                        )
                    ) : (
                        <Fragment key={selectedArtist.id}>
                            <div className={styles.artistHeader}>
                                <div>
                                    <h1 className={styles.artistTitle}>{selectedArtist.name}</h1>
                                    <p className={styles.artistSubtitle}>
                                        {albums.length} {albums.length === 1 ? 'album' : 'albums'} •{' '}
                                        {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
                                    </p>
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
                                    <span>Play All</span>
                                </button>
                            </div>

                            {albums.length > 0 && (
                                <div className={styles.albumsStrip}>
                                    {albums.map((album) => (
                                        <Link
                                            key={album.id}
                                            to={`/music/albums/${encodeURIComponent(album.id)}`}
                                            className={styles.albumChip}
                                            {...queueDragSource(
                                                { kind: 'album', albumId: album.id },
                                                album.title,
                                            )}
                                            onContextMenu={(event) =>
                                                openContextMenu(event, albumMenuItems(album.id))
                                            }
                                        >
                                            {album.artworkUrl && (
                                                <img
                                                    src={album.artworkUrl}
                                                    alt={album.title}
                                                    className={styles.albumThumb}
                                                />
                                            )}
                                            <div className={styles.albumChipMeta}>
                                                <span className={styles.albumChipTitle}>
                                                    {album.title}
                                                </span>
                                                {album.year && (
                                                    <span className={styles.albumChipYear}>
                                                        {album.year}
                                                    </span>
                                                )}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {viewMode === 'coverflow' ? (
                                <CoverFlowSplitView
                                    albums={albums}
                                    tracks={tracks}
                                    showArtistColumn={false}
                                />
                            ) : (
                                <TrackTable
                                    tracks={tracks}
                                    showArtistColumn={false}
                                    albumArtList={viewMode === 'grid'}
                                />
                            )}
                        </Fragment>
                    )}
                </LoadingArea>
            </div>
        </div>
    );
}
