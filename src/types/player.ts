import type { Track } from './media';

export type RepeatMode = 'off' | 'all' | 'one';

export type ThemeId = 'itunes-10';

export interface PlayerState {
    queue: Track[];
    currentIndex: number;
    isPlaying: boolean;
    isLoading: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    isMuted: boolean;
    shuffle: boolean;
    repeat: RepeatMode;
    error: string | null;
}
