import { Link } from 'react-router-dom';
import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { PlayIcon } from '@/components/icons/TransportIcons';
import { useContextMenu } from '@/components/menu/ContextMenu';
import { useAlbumMenuItems } from '@/components/menu/useAlbumMenuItems';
import type { Album } from '@/types/media';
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

    if (albums.length === 0) {
        return <div className={styles.emptyState}>{emptyMessage}</div>;
    }

    return (
        <div className={styles.gridWrap}>
            <div className={styles.grid}>
                {albums.map((album) => (
                    <article
                        key={album.id}
                        className={styles.card}
                        onContextMenu={(event) => openContextMenu(event, albumMenuItems(album.id))}
                    >
                        <div className={styles.coverBox}>
                            <Link
                                to={`/music/albums/${encodeURIComponent(album.id)}`}
                                className={styles.coverLink}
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
