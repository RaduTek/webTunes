import { useShowTrackInfo } from '@/components/info/TrackInfoProvider';
import { usePlayerActions } from '@/state/PlayerContext';
import type { Track } from '@/types/media';
import type { ContextMenuItem } from './ContextMenu';

/** Menu entries for a track in the library; `play` starts it in its surrounding list. */
export function useTrackMenuItems() {
    const { queueNext, addToQueue } = usePlayerActions();
    const showTrackInfo = useShowTrackInfo();

    return (track: Track, play: () => void): ContextMenuItem[] => [
        { label: 'Play', onSelect: play },
        'separator',
        { label: 'Play next', onSelect: () => queueNext([track]) },
        { label: 'Add to queue', onSelect: () => addToQueue([track]) },
        'separator',
        { label: 'Get Info', onSelect: () => showTrackInfo(track) },
    ];
}
