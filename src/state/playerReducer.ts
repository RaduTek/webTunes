import type { Track } from '@/types/media';
import type { PlayerState, RepeatMode } from '@/types/player';

export const INITIAL_PLAYER_STATE: PlayerState = {
    queue: [],
    currentIndex: -1,
    playId: 0,
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    volume: 0.85,
    isMuted: false,
    shuffle: false,
    shuffleOrder: null,
    repeat: 'off',
    error: null,
};

export type PlayerAction =
    | { type: 'PLAY_QUEUE'; queue: Track[]; startIndex: number; random?: () => number }
    | { type: 'PLAY_INDEX'; index: number }
    | { type: 'PLAY_NEXT'; tracks: Track[] }
    | { type: 'ADD_TO_QUEUE'; tracks: Track[] }
    | { type: 'INSERT_IN_QUEUE'; tracks: Track[]; index: number }
    /** `to` is the gap to move into, counted before the entry is taken out. */
    | { type: 'MOVE_IN_QUEUE'; from: number; to: number }
    | { type: 'MOVE_NEXT'; index: number }
    | { type: 'REMOVE_FROM_QUEUE'; index: number }
    | { type: 'SET_PLAYING'; isPlaying: boolean }
    | { type: 'SET_LOADING'; isLoading: boolean }
    | { type: 'SET_TIME'; currentTime: number }
    | { type: 'SET_DURATION'; duration: number }
    | { type: 'SET_VOLUME'; volume: number }
    | { type: 'TOGGLE_MUTE' }
    | { type: 'TOGGLE_SHUFFLE'; random?: () => number }
    | { type: 'CYCLE_REPEAT' }
    | { type: 'NEXT_TRACK'; autoAdvance?: boolean }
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

/** Moves the track at `currentIndex` to the top and randomizes the rest. */
function shuffleQueue(queue: Track[], currentIndex: number, random: () => number) {
    const rest = queue.map((_, index) => index).filter((index) => index !== currentIndex);
    for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    const shuffleOrder = [currentIndex, ...rest];
    return {
        queue: shuffleOrder.map((index) => queue[index]),
        currentIndex: 0,
        shuffleOrder,
    };
}

function unshuffleQueue(queue: Track[], currentIndex: number, shuffleOrder: number[]) {
    const restored = new Array<Track>(queue.length);
    shuffleOrder.forEach((originalIndex, index) => {
        restored[originalIndex] = queue[index];
    });
    return { queue: restored, currentIndex: shuffleOrder[currentIndex], shuffleOrder: null };
}

/**
 * Puts tracks at `index` in the queue. While shuffled, `originalIndex` is where they land
 * once the previous order is restored. Tracks added to an empty queue are loaded, not played.
 */
function insertTracks(
    state: PlayerState,
    tracks: Track[],
    index: number,
    originalIndex: number,
): PlayerState {
    if (tracks.length === 0) {
        return state;
    }
    if (state.currentIndex < 0) {
        return {
            ...state,
            queue: tracks,
            currentIndex: 0,
            shuffleOrder: state.shuffle ? tracks.map((_, i) => i) : null,
            isPlaying: false,
            isLoading: true,
            currentTime: 0,
            duration: tracks[0].durationSeconds,
            error: null,
        };
    }
    const queue = [...state.queue];
    queue.splice(index, 0, ...tracks);
    let shuffleOrder = state.shuffleOrder;
    if (shuffleOrder) {
        shuffleOrder = shuffleOrder.map((i) => (i >= originalIndex ? i + tracks.length : i));
        shuffleOrder.splice(index, 0, ...tracks.map((_, i) => originalIndex + i));
    }
    return {
        ...state,
        queue,
        shuffleOrder,
        currentIndex:
            index <= state.currentIndex ? state.currentIndex + tracks.length : state.currentIndex,
    };
}

function insertNext(state: PlayerState, tracks: Track[]): PlayerState {
    const originalIndex = (state.shuffleOrder?.[state.currentIndex] ?? state.currentIndex) + 1;
    return insertTracks(state, tracks, state.currentIndex + 1, originalIndex);
}

function insertAt(state: PlayerState, tracks: Track[], index: number): PlayerState {
    const at = Math.max(0, Math.min(index, state.queue.length));
    // Unshuffled, they follow whatever they were dropped after; at the end, everything
    let originalIndex = at;
    if (state.shuffleOrder && at > 0 && at < state.queue.length) {
        originalIndex = state.shuffleOrder[at - 1] + 1;
    }
    return insertTracks(state, tracks, at, originalIndex);
}

/** Reorders the queue as played; a shuffled queue still restores to its previous order. */
function moveEntry(state: PlayerState, from: number, to: number): PlayerState {
    const target = Math.max(0, Math.min(to > from ? to - 1 : to, state.queue.length - 1));
    if (!state.queue[from] || target === from) {
        return state;
    }
    const move = <T>(items: T[]) => {
        const moved = [...items];
        moved.splice(target, 0, ...moved.splice(from, 1));
        return moved;
    };
    const positions = move(state.queue.map((_, i) => i));
    return {
        ...state,
        queue: move(state.queue),
        shuffleOrder: state.shuffleOrder && move(state.shuffleOrder),
        currentIndex: positions.indexOf(state.currentIndex),
    };
}

/** Takes the entry at `index` out of the queue, leaving playback state to the caller. */
function withoutEntry(state: PlayerState, index: number): PlayerState {
    const removed = state.shuffleOrder?.[index];
    return {
        ...state,
        queue: state.queue.filter((_, i) => i !== index),
        shuffleOrder:
            state.shuffleOrder &&
            state.shuffleOrder.filter((_, i) => i !== index).map((i) => (i > removed! ? i - 1 : i)),
        currentIndex: index < state.currentIndex ? state.currentIndex - 1 : state.currentIndex,
    };
}

function removeFromQueue(state: PlayerState, index: number): PlayerState {
    if (!state.queue[index]) {
        return state;
    }
    const next = withoutEntry(state, index);
    if (index !== state.currentIndex) {
        return next;
    }

    // The current track was removed: carry on with whatever took its place
    const reset = { ...next, currentTime: 0, error: null };
    if (next.queue.length === 0) {
        return {
            ...reset,
            currentIndex: -1,
            shuffleOrder: null,
            isPlaying: false,
            isLoading: false,
            duration: 0,
        };
    }
    const pastEnd = index >= next.queue.length;
    const currentIndex = !pastEnd ? index : state.repeat === 'all' ? 0 : index - 1;
    return {
        ...reset,
        currentIndex,
        playId: state.playId + 1,
        isPlaying: state.isPlaying && (!pastEnd || state.repeat === 'all'),
        isLoading: true,
        duration: next.queue[currentIndex].durationSeconds,
    };
}

export function pickNextIndex(
    state: PlayerState,
    autoAdvance = false,
): { nextIndex: number; shouldKeepPlaying: boolean } {
    const length = state.queue.length;
    if (length === 0 || state.currentIndex < 0) {
        return { nextIndex: -1, shouldKeepPlaying: false };
    }

    if (autoAdvance && state.repeat === 'one') {
        return { nextIndex: state.currentIndex, shouldKeepPlaying: true };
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
            const order = state.shuffle
                ? shuffleQueue(action.queue, safeIndex, action.random ?? Math.random)
                : { queue: action.queue, currentIndex: safeIndex, shuffleOrder: null };
            return {
                ...state,
                ...order,
                playId: state.playId + 1,
                isPlaying: true,
                isLoading: true,
                currentTime: 0,
                duration: target.durationSeconds,
                error: null,
            };
        }
        case 'PLAY_INDEX': {
            // Jumps within the queue as it stands, so a shuffled order is not reshuffled.
            const target = state.queue[action.index];
            if (!target) {
                return state;
            }
            return {
                ...state,
                currentIndex: action.index,
                playId: state.playId + 1,
                isPlaying: true,
                isLoading: true,
                currentTime: 0,
                duration: target.durationSeconds,
                error: null,
            };
        }
        case 'PLAY_NEXT':
            return insertNext(state, action.tracks);
        case 'ADD_TO_QUEUE':
            return insertTracks(state, action.tracks, state.queue.length, state.queue.length);
        case 'INSERT_IN_QUEUE':
            return insertAt(state, action.tracks, action.index);
        case 'MOVE_IN_QUEUE':
            return moveEntry(state, action.from, action.to);
        case 'MOVE_NEXT': {
            const track = state.queue[action.index];
            if (!track || action.index === state.currentIndex) {
                return state;
            }
            return insertNext(withoutEntry(state, action.index), [track]);
        }
        case 'REMOVE_FROM_QUEUE':
            return removeFromQueue(state, action.index);
        case 'SET_PLAYING':
            // Asking to play again is a retry, so the last failure no longer applies
            return {
                ...state,
                isPlaying: action.isPlaying,
                error: action.isPlaying ? null : state.error,
            };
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
        case 'TOGGLE_SHUFFLE': {
            const shuffle = !state.shuffle;
            if (state.currentIndex < 0) {
                return { ...state, shuffle };
            }
            if (shuffle) {
                return {
                    ...state,
                    ...shuffleQueue(state.queue, state.currentIndex, action.random ?? Math.random),
                    shuffle,
                };
            }
            return {
                ...state,
                ...(state.shuffleOrder &&
                    unshuffleQueue(state.queue, state.currentIndex, state.shuffleOrder)),
                shuffle,
            };
        }
        case 'CYCLE_REPEAT':
            return { ...state, repeat: nextRepeatMode(state.repeat) };
        case 'NEXT_TRACK': {
            const { nextIndex, shouldKeepPlaying } = pickNextIndex(state, action.autoAdvance);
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
                playId: state.playId + 1,
                isPlaying: true,
                isLoading: true,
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
                playId: state.playId + 1,
                isPlaying: true,
                isLoading: true,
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
