import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { CoverFlowSplitView } from '@/components/library/CoverFlowSplitView';
import { TrackTable } from '@/components/library/TrackTable';
import { usePlayer } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import { useViewMode } from '@/state/ViewModeContext';
import type { Album, Artist, Track } from '@/types/media';
import { summarizeTracks } from '@/utils/format';
import styles from './ArtistsPage.module.css';

export function ArtistsPage() {
    const { artistId } = useParams<{ artistId?: string }>();
    const navigate = useNavigate();
    const { provider, searchQuery, setStatusSummary } = useSource();
    const { playTrack } = usePlayer();
    const { viewMode } = useViewMode();

    const [artists, setArtists] = useState<Artist[]>([]);
    const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
    const [albums, setAlbums] = useState<Album[]>([]);
    const [tracks, setTracks] = useState<Track[]>([]);
    const [loadingList, setLoadingList] = useState(true);
    const [loadingDetail, setLoadingDetail] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setLoadingList(true);

        provider
            .getArtists({ search: searchQuery || undefined })
            .then((loaded) => {
                if (cancelled) {
                    return;
                }
                setArtists(loaded);
                if (!artistId && loaded.length > 0) {
                    navigate(`/music/artists/${encodeURIComponent(loaded[0].id)}`, {
                        replace: true,
                    });
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setArtists([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingList(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [provider, searchQuery, artistId, navigate]);

    useEffect(() => {
        if (!artistId) {
            setSelectedArtist(null);
            setAlbums([]);
            setTracks([]);
            return;
        }
        let cancelled = false;
        setLoadingDetail(true);

        provider
            .getArtistDetail(decodeURIComponent(artistId))
            .then((detail) => {
                if (cancelled) {
                    return;
                }
                setSelectedArtist(detail.artist);
                setAlbums(detail.albums);
                setTracks(detail.tracks);
                setStatusSummary(summarizeTracks(detail.tracks));
            })
            .catch(() => {
                if (!cancelled) {
                    setSelectedArtist(null);
                    setAlbums([]);
                    setTracks([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingDetail(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [artistId, provider, setStatusSummary]);

    const decodedArtistId = artistId ? decodeURIComponent(artistId) : null;

    return (
        <div className={styles.splitView}>
            <div className={styles.artistListPane}>
                <div className={styles.paneHeader}>Artists ({artists.length})</div>
                {loadingList ? (
                    <div className={styles.hint}>Loading artists...</div>
                ) : artists.length === 0 ? (
                    <div className={styles.hint}>No artists found.</div>
                ) : (
                    <ul className={styles.artistList}>
                        {artists.map((artist) => {
                            const isSelected = decodedArtistId === artist.id;
                            return (
                                <li key={artist.id}>
                                    <Link
                                        to={`/music/artists/${encodeURIComponent(artist.id)}`}
                                        className={`${styles.artistItem} ${isSelected ? styles.artistItemSelected : ''}`}
                                    >
                                        <span className={styles.artistName}>{artist.name}</span>
                                        <span className={styles.artistCount}>
                                            {artist.albumCount}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div className={styles.detailPane}>
                {loadingDetail ? (
                    <div className={styles.hint}>Loading artist library...</div>
                ) : !selectedArtist ? (
                    <div className={styles.hint}>Select an artist to view albums and songs.</div>
                ) : (
                    <>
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
                    </>
                )}
            </div>
        </div>
    );
}
