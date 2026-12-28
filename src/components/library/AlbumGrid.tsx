import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import { useTypeAhead } from '@/hooks/useTypeAhead';
import type { Album } from '@/types/media';
import { focusItem, getPageSize, navigateList } from '@/utils/listNavigation';
import { queueDragSource } from '@/utils/queueDrag';
import styles from './AlbumGrid.module.css';

interface AlbumGridProps {
    albums: Album[];
    onQuickPlay?: (album: Album) => void;
    emptyMessage?: string;
}

export function AlbumGrid({
    albums,
    onQuickPlay,
    emptyMessage = 'No albums found.',
}: AlbumGridProps) {
    const openContextMenu = useContextMenu();
    const albumMenuItems = useAlbumMenuItems();
    const wrapRef = useRef<HTMLDivElement>(null);
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const tabStopId = albums.some((album) => album.id === focusedId) ? focusedId : albums[0]?.id;

    const typeAhead = useTypeAhead();

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>, index: number) => {
        const wrap = wrapRef.current;
        if (!wrap) {
            return;
        }
        const cards = Array.from(wrap.querySelectorAll('article'));
        const next =
            typeAhead(event, () => albums.map((album) => album.title)) ??
            navigateList(event, index, albums.length, {
                pageSize: getPageSize(wrap, event.currentTarget),
                columns: cards.filter((card) => card.offsetTop === cards[0].offsetTop).length,
            });
        const link = next === null || next < 0 ? null : cards[next].querySelector('a');
        if (link) {
            // One row of context is already several albums
            focusItem(wrap, link, 1);
        }
    };

    if (albums.length === 0) {
        return <div className={styles.emptyState}>{emptyMessage}</div>;
    }

    return (
        <div ref={wrapRef} className={styles.gridWrap}>
            <div className={styles.grid}>
                {albums.map((album, index) => (
                    <article
                        key={album.id}
                        className={styles.card}
                        {...queueDragSource({ kind: 'album', albumId: album.id }, album.title)}
                        onFocus={() => setFocusedId(album.id)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        onContextMenu={(event) => openContextMenu(event, albumMenuItems(album.id))}
                    >
                        <div className={styles.coverBox}>
                            <Link
                                to={`/music/albums/${encodeURIComponent(album.id)}`}
                                className={styles.coverLink}
                                tabIndex={album.id === tabStopId ? 0 : -1}
                            >
                                {album.artworkUrl ? (
                                    <img
                                        src={album.artworkUrl}
                                        alt={`${album.title} cover`}
                                        className={styles.coverImg}
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className={styles.coverPlaceholder}>
                                        <MusicNoteIcon width="36" height="36" />
                                    </div>
                                )}
                            </Link>
                            {onQuickPlay && (
                                <button
                                    type="button"
                                    className={styles.quickPlayBtn}
                                    tabIndex={album.id === tabStopId ? 0 : -1}
                                    onClick={() => onQuickPlay(album)}
                                    title={`Play ${album.title}`}
                                    aria-label={`Play ${album.title}`}
                                >
                                    <PlayIcon width="15" height="15" />
                                </button>
                            )}
                        </div>

                        <Link
                            to={`/music/albums/${encodeURIComponent(album.id)}`}
                            className={styles.albumTitle}
                            tabIndex={-1}
                            title={album.title}
                        >
                            {album.title}
                        </Link>
                        <div className={styles.albumArtist} title={album.artist}>
                            {album.artist}
                            {album.year ? ` • ${album.year}` : ''}
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}
