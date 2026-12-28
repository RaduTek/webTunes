import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Track } from '@/types/media';
import { TrackInfoModal } from './TrackInfoModal';

const TrackInfoContext = createContext<(track: Track) => void>(() => undefined);

export function TrackInfoProvider({ children }: { children: ReactNode }) {
    const [track, setTrack] = useState<Track | null>(null);
    const close = useCallback(() => setTrack(null), []);

    return (
        <TrackInfoContext.Provider value={setTrack}>
            {children}
            {track && <TrackInfoModal track={track} onClose={close} />}
        </TrackInfoContext.Provider>
    );
}

/** Returns a function that opens the Get Info window for a track. */
export function useShowTrackInfo(): (track: Track) => void {
    return useContext(TrackInfoContext);
}
