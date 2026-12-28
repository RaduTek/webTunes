import type { Track } from '@/types/media';
import type { PlayerState, RepeatMode } from '@/types/player';

export const INITIAL_PLAYER_STATE: PlayerState = {
    queue: [],
    currentIndex: -1,
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    volume: 0.85,
    isMuted: false,
    shuffle: false,
    repeat: 'off',
    error: null,
};

export type PlayerAction =
    | { type: 'PLAY_QUEUE'; queue: Track[]; startIndex: number }
    | { type: 'SET_PLAYING'; isPlaying: boolean }
    | { type: 'SET_LOADING'; isLoading: boolean }
    | { type: 'SET_TIME'; currentTime: number }
    | { type: 'SET_DURATION'; duration: number }
    | { type: 'SET_VOLUME'; volume: number }
    | { type: 'TOGGLE_MUTE' }
    | { type: 'TOGGLE_SHUFFLE' }
    | { type: 'CYCLE_REPEAT' }
    | { type: 'NEXT_TRACK'; randomValue?: number; autoAdvance?: boolean }
    | { type: 'PREV_TRACK' }
    | { type: 'SET_ERROR'; error: string | null }
    | { type: 'CLEAR_QUEUE' };

function nextRepeatMode(current: RepeatMode): RepeatMode {
    if (current === 'off') {
        return 'all';
    }
    if (current === 'all') {
        return 'one';
    }
    return 'off';
}

export function pickNextIndex(
    state: PlayerState,
    randomValue = Math.random(),
    autoAdvance = false,
): { nextIndex: number; shouldKeepPlaying: boolean } {
    const length = state.queue.length;
    if (length === 0 || state.currentIndex < 0) {
        return { nextIndex: -1, shouldKeepPlaying: false };
    }

    if (autoAdvance && state.repeat === 'one') {
        return { nextIndex: state.currentIndex, shouldKeepPlaying: true };
    }

    if (state.shuffle && length > 1) {
        const offset = 1 + Math.floor(randomValue * (length - 1));
        return {
            nextIndex: (state.currentIndex + offset) % length,
            shouldKeepPlaying: true,
        };
    }

    if (state.currentIndex + 1 < length) {
        return { nextIndex: state.currentIndex + 1, shouldKeepPlaying: true };
    }

    if (state.repeat === 'all') {
        return { nextIndex: 0, shouldKeepPlaying: true };
    }

    return { nextIndex: state.currentIndex, shouldKeepPlaying: false };
}

export function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
    switch (action.type) {
        case 'PLAY_QUEUE': {
            if (action.queue.length === 0) {
                return state;
            }
            const safeIndex = Math.max(0, Math.min(action.startIndex, action.queue.length - 1));
            const target = action.queue[safeIndex];
            return {
                ...state,
                queue: action.queue,
                currentIndex: safeIndex,
                isPlaying: true,
                isLoading: true,
                currentTime: 0,
                duration: target.durationSeconds,
                error: null,
            };
        }
        case 'SET_PLAYING':
            return { ...state, isPlaying: action.isPlaying };
        case 'SET_LOADING':
            return { ...state, isLoading: action.isLoading };
        case 'SET_TIME':
            return { ...state, currentTime: action.currentTime };
        case 'SET_DURATION':
            return { ...state, duration: action.duration };
        case 'SET_VOLUME': {
            const clamped = Math.max(0, Math.min(1, action.volume));
            return {
                ...state,
                volume: clamped,
                isMuted: clamped === 0,
            };
        }
        case 'TOGGLE_MUTE':
            return { ...state, isMuted: !state.isMuted };
        case 'TOGGLE_SHUFFLE':
            return { ...state, shuffle: !state.shuffle };
        case 'CYCLE_REPEAT':
            return { ...state, repeat: nextRepeatMode(state.repeat) };
        case 'NEXT_TRACK': {
            const { nextIndex, shouldKeepPlaying } = pickNextIndex(
                state,
                action.randomValue,
                action.autoAdvance,
            );
            if (nextIndex < 0) {
                return state;
            }
            if (!shouldKeepPlaying) {
                return {
                    ...state,
                    isPlaying: false,
                    currentTime: 0,
                };
            }
            const nextTrack = state.queue[nextIndex];
            return {
                ...state,
                currentIndex: nextIndex,
                isPlaying: true,
                isLoading: nextIndex !== state.currentIndex,
                currentTime: 0,
                duration: nextTrack.durationSeconds,
                error: null,
            };
        }
        case 'PREV_TRACK': {
            if (state.queue.length === 0 || state.currentIndex < 0) {
                return state;
            }
            if (state.currentTime > 3) {
                return { ...state, currentTime: 0 };
            }
            const prevIndex =
                state.currentIndex > 0
                    ? state.currentIndex - 1
                    : state.repeat === 'all'
                      ? state.queue.length - 1
                      : 0;
            const prevTrack = state.queue[prevIndex];
            return {
                ...state,
                currentIndex: prevIndex,
                isPlaying: true,
                isLoading: prevIndex !== state.currentIndex,
                currentTime: 0,
                duration: prevTrack.durationSeconds,
                error: null,
            };
        }
        case 'SET_ERROR':
            return { ...state, error: action.error, isLoading: false, isPlaying: false };
        case 'CLEAR_QUEUE':
            return {
                ...INITIAL_PLAYER_STATE,
                volume: state.volume,
                isMuted: state.isMuted,
                shuffle: state.shuffle,
                repeat: state.repeat,
            };
        default:
            return state;
    }
}
