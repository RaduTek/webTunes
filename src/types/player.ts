import type { Track } from './media';

export type RepeatMode = 'off' | 'all' | 'one';

export type ThemeId = 'itunes-10';

export interface PlayerState {
    queue: Track[];
    currentIndex: number;
    /** Bumped on every (re)start, so that a repeated track is played again. */
    playId: number;
    isPlaying: boolean;
    isLoading: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    isMuted: boolean;
    shuffle: boolean;
    /** While shuffled, the unshuffled position of each queue entry; otherwise null. */
    shuffleOrder: number[] | null;
    repeat: RepeatMode;
    error: string | null;
}
