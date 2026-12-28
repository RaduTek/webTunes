import { usePlayerActions } from '@/state/PlayerContext';
import { useSource } from '@/state/SourceContext';
import type { Track } from '@/types/media';
import type { ContextMenuItem } from './ContextMenu';

/** Menu entries for an album. Its tracks are fetched when the caller does not have them. */
export function useAlbumMenuItems() {
    const { provider } = useSource();
    const { playTrack, queueNext, addToQueue } = usePlayerActions();

    return (albumId: string, knownTracks?: Track[]): ContextMenuItem[] => {
        const withTracks = (action: (tracks: Track[]) => void) => async () => {
            try {
                const tracks = knownTracks?.length
                    ? knownTracks
                    : (await provider.getAlbumDetail(albumId)).tracks;
                if (tracks.length > 0) {
                    action(tracks);
                }
            } catch {
                // Ignore load errors here; the album's detail view surfaces them if opened.
            }
        };

        return [
            { label: 'Play', onSelect: withTracks((tracks) => playTrack(tracks[0], tracks)) },
            'separator',
            { label: 'Play next', onSelect: withTracks(queueNext) },
            { label: 'Add to queue', onSelect: withTracks(addToQueue) },
        ];
    };
}
