import { MusicNoteIcon } from '@/components/icons/SidebarIcons';
import { usePlayerState } from '@/state/PlayerContext';
import styles from './NowPlayingArtwork.module.css';

export function NowPlayingArtwork() {
    const { currentTrack } = usePlayerState();

    return (
        <div className={styles.frame}>
            {currentTrack?.artworkUrl ? (
                <img
                    className={styles.image}
                    src={currentTrack.artworkUrl}
                    alt={`Cover art for ${currentTrack.album}`}
                />
            ) : (
                <MusicNoteIcon className={styles.placeholder} width="48" height="48" />
            )}
        </div>
    );
}
