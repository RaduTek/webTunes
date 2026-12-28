import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CoverFlow } from '@/components/library/CoverFlow';
import { TrackTable } from '@/components/library/TrackTable';
import { usePlayerActions, usePlayerState } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Album, Track } from '@/types/media';
import styles from './CoverFlowSplitView.module.css';

const DEFAULT_PANE_HEIGHT = 330;
const MIN_PANE_HEIGHT = 210;
const MIN_TABLE_HEIGHT = 120;

interface CoverFlowSplitViewProps {
    tracks: Track[];
    albums?: Album[];
    showAlbumColumn?: boolean;
    showArtistColumn?: boolean;
    showTrackNumber?: boolean;
    emptyMessage?: string;
}

function deriveAlbumsFromTracks(tracks: Track[]): Album[] {
    const map = new Map<string, Album>();
    for (const track of tracks) {
        const key = track.albumId || `${track.albumArtist || track.artist}::${track.album}`;
        const existing = map.get(key);
        if (existing) {
            existing.trackCount += 1;
            existing.durationSeconds += track.durationSeconds;
            if (!existing.artworkUrl && track.artworkUrl) {
                existing.artworkUrl = track.artworkUrl;
            }
            if (!existing.year && track.year) {
                existing.year = track.year;
            }
        } else {
            map.set(key, {
                id: track.albumId || key,
                sourceId: track.sourceId,
                title: track.album || 'Unknown Album',
                artist: track.albumArtist || track.artist || 'Unknown Artist',
                artistId: track.artistId,
                year: track.year,
                genre: track.genre,
                trackCount: 1,
                durationSeconds: track.durationSeconds,
                artworkUrl: track.artworkUrl,
            });
        }
    }
    return Array.from(map.values()).sort(
        (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
    );
}

export function CoverFlowSplitView({
    tracks,
    albums: albumsProp,
    showAlbumColumn = true,
    showArtistColumn = true,
    showTrackNumber = false,
    emptyMessage,
}: CoverFlowSplitViewProps) {
    const { provider } = useSource();
    const { currentTrack } = usePlayerState();
    const { playTrack } = usePlayerActions();
    const navigate = useNavigate();

    const containerRef = useRef<HTMLDivElement | null>(null);
    const draggingRef = useRef(false);

    const albums = useMemo(() => {
        if (albumsProp) {
            return [...albumsProp].sort(
                (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
            );
        }
        return deriveAlbumsFromTracks(tracks);
    }, [albumsProp, tracks]);

    const tracksByAlbumId = useMemo(() => {
        const map = new Map<string, Track[]>();
        for (const track of tracks) {
            const key = track.albumId || `${track.albumArtist || track.artist}::${track.album}`;
            const list = map.get(key);
            if (list) {
                list.push(track);
            } else {
                map.set(key, [track]);
            }
        }
        map.forEach((list) => {
            list.sort((a, b) => a.discNumber - b.discNumber || a.trackNumber - b.trackNumber);
        });
        return map;
    }, [tracks]);

    const [activeAlbumId, setActiveAlbumId] = useState<string | null>(() => albums[0]?.id ?? null);
    const [externalSelectSeq, setExternalSelectSeq] = useState(0);
    const [paneHeight, setPaneHeight] = useState(DEFAULT_PANE_HEIGHT);

    useEffect(() => {
        setActiveAlbumId((prev) =>
            prev && albums.some((a) => a.id === prev) ? prev : (albums[0]?.id ?? null),
        );
    }, [albums]);

    const handlePointerMove = useCallback((event: PointerEvent) => {
        if (!draggingRef.current || !containerRef.current) {
            return;
        }
        const rect = containerRef.current.getBoundingClientRect();
        const maxPaneHeight = Math.max(MIN_PANE_HEIGHT, rect.height - MIN_TABLE_HEIGHT);
        const nextHeight = Math.max(
            MIN_PANE_HEIGHT,
            Math.min(maxPaneHeight, Math.round(event.clientY - rect.top)),
        );
        setPaneHeight(nextHeight);
    }, []);

    const handlePointerUp = useCallback(() => {
        if (draggingRef.current) {
            draggingRef.current = false;
            document.body.style.cursor = '';
        }
    }, []);

    useEffect(() => {
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, [handlePointerMove, handlePointerUp]);

    const startResizing = () => {
        draggingRef.current = true;
        document.body.style.cursor = 'row-resize';
    };

    const handleActiveAlbumChange = useCallback((album: Album) => {
        setActiveAlbumId(album.id);
    }, []);

    const handlePlayAlbum = useCallback(
        async (album: Album) => {
            const cached = tracksByAlbumId.get(album.id);
            if (cached && cached.length > 0) {
                playTrack(cached[0], cached);
                return;
            }
            try {
                const detail = await provider.getAlbumDetail(album.id);
                if (detail.tracks.length > 0) {
                    playTrack(detail.tracks[0], detail.tracks);
                }
            } catch {
                // Ignore playback load error here; detail view surfaces errors if opened.
            }
        },
        [tracksByAlbumId, provider, playTrack],
    );

    const handlePlayTrack = useCallback(
        (track: Track, albumTracks: Track[]) => {
            playTrack(track, albumTracks);
        },
        [playTrack],
    );

    const handleOpenAlbum = useCallback(
        (album: Album) => {
            navigate(`/music/albums/${encodeURIComponent(album.id)}`);
        },
        [navigate],
    );

    const handleSelectTrack = useCallback((track: Track) => {
        const key = track.albumId || `${track.albumArtist || track.artist}::${track.album}`;
        if (key) {
            setActiveAlbumId(key);
            setExternalSelectSeq((seq) => seq + 1);
        }
    }, []);

    return (
        <div ref={containerRef} className={styles.container}>
            <section
                className={styles.coverFlowPane}
                style={{ height: paneHeight }}
                aria-label="Cover Flow"
            >
                <CoverFlow
                    // Remounted when results appear, so that its listeners attach to the stage
                    key={albums.length === 0 ? 'empty' : 'filled'}
                    albums={albums}
                    activeAlbumId={activeAlbumId}
                    externalSelectSeq={externalSelectSeq}
                    tracksByAlbumId={tracksByAlbumId}
                    playingTrackId={currentTrack?.id ?? null}
                    onActiveAlbumChange={handleActiveAlbumChange}
                    onPlayAlbum={handlePlayAlbum}
                    onPlayTrack={handlePlayTrack}
                    onOpenAlbum={handleOpenAlbum}
                />

                <div
                    className={styles.splitter}
                    onPointerDown={startResizing}
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize Cover Flow pane"
                >
                    <span className={styles.splitterGrip} />
                </div>
            </section>

            <section className={styles.tablePane} aria-label="Tracks">
                <TrackTable
                    tracks={tracks}
                    showAlbumColumn={showAlbumColumn}
                    showArtistColumn={showArtistColumn}
                    showTrackNumber={showTrackNumber}
                    selectedAlbumId={activeAlbumId}
                    onSelectTrack={handleSelectTrack}
                    emptyMessage={emptyMessage}
                />
            </section>
        </div>
    );
}
