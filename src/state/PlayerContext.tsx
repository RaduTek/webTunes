import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useReducer,
    useRef,
    type ReactNode,
} from 'react';
import type { Track } from '@/types/media';
import type { PlayerState } from '@/types/player';
import { useSource } from './SourceContext';
import { INITIAL_PLAYER_STATE, playerReducer } from './playerReducer';
import { loadPlayerSettings, savePlayerSettings } from './playerSettingsStorage';

export interface PlayerActions {
    playTrack: (track: Track, queue?: Track[]) => void;
    playQueueIndex: (index: number) => void;
    /** Queues tracks to follow the current one. */
    queueNext: (tracks: Track[]) => void;
    addToQueue: (tracks: Track[]) => void;
    insertInQueue: (tracks: Track[], index: number) => void;
    /** Moves a queued entry into the gap before the entry at `to`. */
    moveInQueue: (from: number, to: number) => void;
    /** Moves a queued entry to follow the current one. */
    moveToNext: (index: number) => void;
    removeFromQueue: (index: number) => void;
    togglePlayPause: () => void;
    playNext: () => void;
    playPrevious: () => void;
    seek: (timeSeconds: number) => void;
    /** Changes the audible volume only; follow up with setVolume to store it. */
    previewVolume: (volume: number) => void;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    toggleShuffle: () => void;
    cycleRepeat: () => void;
}

export interface PlayerPlaybackState {
    queue: Track[];
    currentIndex: number;
    currentTrack: Track | null;
    isPlaying: boolean;
    isLoading: boolean;
    shuffle: boolean;
    repeat: PlayerState['repeat'];
    error: string | null;
}

export interface PlayerTimeState {
    currentTime: number;
    duration: number;
}

export interface PlayerVolumeState {
    volume: number;
    isMuted: boolean;
}

const PlayerActionsContext = createContext<PlayerActions | null>(null);
const PlayerStateContext = createContext<PlayerPlaybackState | null>(null);
const PlayerTimeContext = createContext<PlayerTimeState | null>(null);
const PlayerVolumeContext = createContext<PlayerVolumeState | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
    const { getProvider } = useSource();
    const [state, dispatch] = useReducer(playerReducer, INITIAL_PLAYER_STATE, (initial) => ({
        ...initial,
        ...loadPlayerSettings(),
    }));
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const loadedTrackKeyRef = useRef<string | null>(null);
    const loadedPlayIdRef = useRef(0);
    const releaseRef = useRef<(() => void) | null>(null);
    const isPlayingRef = useRef(false);
    const resolvingRef = useRef(false);
    const loadFailedRef = useRef(false);
    const fetchAbortRef = useRef<AbortController | null>(null);
    const usedAuthFallbackRef = useRef(false);
    const currentTrackRef = useRef<Track | null>(null);

    const currentTrack =
        state.currentIndex >= 0 && state.currentIndex < state.queue.length
            ? state.queue[state.currentIndex]
            : null;
    currentTrackRef.current = currentTrack;

    isPlayingRef.current = state.isPlaying;

    const releaseStream = useCallback(() => {
        releaseRef.current?.();
        releaseRef.current = null;
    }, []);

    if (!audioRef.current && typeof Audio !== 'undefined') {
        audioRef.current = new Audio();
        audioRef.current.preload = 'auto';
    }

    // Load new track audio source whenever currentTrack changes
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) {
            return;
        }

        if (!currentTrack) {
            fetchAbortRef.current?.abort();
            fetchAbortRef.current = null;
            releaseStream();
            audio.pause();
            audio.removeAttribute('src');
            loadedTrackKeyRef.current = null;
            usedAuthFallbackRef.current = false;
            resolvingRef.current = false;
            return;
        }

        const trackKey = `${currentTrack.sourceId}:${currentTrack.id}`;
        const isNewPlay = loadedPlayIdRef.current !== state.playId;
        loadedPlayIdRef.current = state.playId;
        // A new play of the loaded track only rewinds it, unless it had failed to load
        const retry = loadFailedRef.current ? isNewPlay || state.isPlaying : false;
        if (loadedTrackKeyRef.current !== trackKey || retry || (isNewPlay && audio.error)) {
            fetchAbortRef.current?.abort();
            const controller = new AbortController();
            fetchAbortRef.current = controller;
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
            releaseStream();
            loadedTrackKeyRef.current = trackKey;
            usedAuthFallbackRef.current = false;
            loadFailedRef.current = false;
            resolvingRef.current = true;
            dispatch({ type: 'SET_LOADING', isLoading: true });

            const provider = getProvider(currentTrack.sourceId);
            const resolved = provider
                ? provider.resolveStreamUrl(currentTrack, controller.signal)
                : Promise.reject(new Error("This song's source has been disconnected."));
            void resolved.then(
                ({ url, release }) => {
                    if (controller.signal.aborted) {
                        release?.();
                        return;
                    }
                    resolvingRef.current = false;
                    releaseRef.current = release ?? null;
                    audio.src = url;
                    audio.currentTime = 0;
                    if (isPlayingRef.current) {
                        void audio.play().catch(() => {
                            // Errors from <audio> loading are handled by the 'error' listener (including auth fallback).
                        });
                    }
                    if (provider?.reportPlaybackState) {
                        void provider.reportPlaybackState(
                            currentTrack,
                            'start',
                            0,
                            !isPlayingRef.current,
                        );
                    }
                },
                (err: unknown) => {
                    if (controller.signal.aborted) {
                        return;
                    }
                    resolvingRef.current = false;
                    loadFailedRef.current = true;
                    const message = err instanceof Error ? err.message : 'Could not load the song.';
                    dispatch({ type: 'SET_ERROR', error: message });
                },
            );
        } else if (isNewPlay && !resolvingRef.current) {
            audio.currentTime = 0;
            // No load events will follow for a source that is already loaded
            dispatch({ type: 'SET_LOADING', isLoading: false });
            if (state.isPlaying) {
                void audio.play().catch(() => undefined);
            }
        }
    }, [currentTrack, getProvider, releaseStream, state.isPlaying, state.playId]);

    useEffect(() => {
        return () => {
            fetchAbortRef.current?.abort();
            releaseStream();
        };
    }, [releaseStream]);

    // Sync play/pause state to <audio> element
    useEffect(() => {
        const audio = audioRef.current;
        // Without a source there is nothing to play yet, or it failed to load
        if (!audio || !currentTrack || state.isLoading || !audio.getAttribute('src')) {
            return;
        }
        if (state.isPlaying && audio.paused) {
            void audio.play().catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }
                const message =
                    err instanceof Error ? err.message : 'Unable to resume audio playback.';
                dispatch({ type: 'SET_ERROR', error: message });
            });
        } else if (!state.isPlaying && !audio.paused) {
            audio.pause();
        }
    }, [state.isPlaying, state.isLoading, currentTrack]);

    // Sync volume & mute to <audio>
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) {
            return;
        }
        audio.volume = state.isMuted ? 0 : state.volume;
    }, [state.volume, state.isMuted]);

    useEffect(() => {
        savePlayerSettings({
            volume: state.volume,
            isMuted: state.isMuted,
            shuffle: state.shuffle,
            repeat: state.repeat,
        });
    }, [state.volume, state.isMuted, state.shuffle, state.repeat]);

    // Attach HTML5 audio event listeners
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) {
            return;
        }

        const handleTimeUpdate = () => {
            dispatch({ type: 'SET_TIME', currentTime: audio.currentTime });
        };

        const handleLoadedMetadata = () => {
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
                dispatch({ type: 'SET_DURATION', duration: audio.duration });
            }
            dispatch({ type: 'SET_LOADING', isLoading: false });
        };

        const handleCanPlay = () => {
            dispatch({ type: 'SET_LOADING', isLoading: false });
        };

        const handleEnded = () => {
            if (state.repeat === 'one') {
                audio.currentTime = 0;
                void audio.play().catch(() => undefined);
                dispatch({ type: 'SET_TIME', currentTime: 0 });
                return;
            }
            dispatch({ type: 'NEXT_TRACK', autoAdvance: true });
        };

        const handleError = () => {
            const activeTrack = currentTrackRef.current;
            const provider = activeTrack && getProvider(activeTrack.sourceId);
            if (activeTrack && !usedAuthFallbackRef.current && provider?.fetchStreamBlobUrl) {
                usedAuthFallbackRef.current = true;
                dispatch({ type: 'SET_LOADING', isLoading: true });
                const controller = new AbortController();
                fetchAbortRef.current = controller;

                void provider
                    .fetchStreamBlobUrl(activeTrack, controller.signal)
                    .then((blobUrl) => {
                        if (controller.signal.aborted) {
                            URL.revokeObjectURL(blobUrl);
                            return;
                        }
                        releaseStream();
                        releaseRef.current = () => URL.revokeObjectURL(blobUrl);
                        audio.src = blobUrl;
                        audio.currentTime = 0;
                        return audio.play();
                    })
                    .catch((err: unknown) => {
                        if (controller.signal.aborted) {
                            return;
                        }
                        const message =
                            err instanceof Error
                                ? err.message
                                : 'Could not decode or load the audio stream.';
                        dispatch({ type: 'SET_ERROR', error: message });
                    });
                return;
            }

            dispatch({
                type: 'SET_ERROR',
                error: 'Could not decode or load the audio stream.',
            });
        };

        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('canplay', handleCanPlay);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);

        return () => {
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('canplay', handleCanPlay);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('error', handleError);
        };
    }, [getProvider, releaseStream, state.repeat]);

    // MediaSession metadata & hardware key integration
    useEffect(() => {
        if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
            return;
        }
        if (!currentTrack) {
            navigator.mediaSession.metadata = null;
            return;
        }

        navigator.mediaSession.metadata = new MediaMetadata({
            title: currentTrack.title,
            artist: currentTrack.artist,
            album: currentTrack.album,
            artwork: currentTrack.artworkUrl
                ? [{ src: currentTrack.artworkUrl, sizes: '300x300', type: 'image/png' }]
                : [],
        });

        navigator.mediaSession.setActionHandler('play', () =>
            dispatch({ type: 'SET_PLAYING', isPlaying: true }),
        );
        navigator.mediaSession.setActionHandler('pause', () =>
            dispatch({ type: 'SET_PLAYING', isPlaying: false }),
        );
        navigator.mediaSession.setActionHandler('previoustrack', () =>
            dispatch({ type: 'PREV_TRACK' }),
        );
        navigator.mediaSession.setActionHandler('nexttrack', () =>
            dispatch({ type: 'NEXT_TRACK' }),
        );
    }, [currentTrack]);

    // Spacebar play/pause shortcut outside form inputs
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.isContentEditable)
            ) {
                return;
            }
            if (event.code === 'Space' && currentTrack) {
                event.preventDefault();
                dispatch({ type: 'SET_PLAYING', isPlaying: !state.isPlaying });
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentTrack, state.isPlaying]);

    const playTrack = useCallback((track: Track, queue?: Track[]) => {
        const targetQueue = queue && queue.length > 0 ? queue : [track];
        const foundIndex = targetQueue.findIndex((item) => item.id === track.id);
        const startIndex = foundIndex >= 0 ? foundIndex : 0;
        const resolvedQueue = foundIndex >= 0 ? targetQueue : [track, ...targetQueue];
        dispatch({ type: 'PLAY_QUEUE', queue: resolvedQueue, startIndex });
    }, []);

    const playQueueIndex = useCallback((index: number) => {
        dispatch({ type: 'PLAY_INDEX', index });
    }, []);

    const queueNext = useCallback((tracks: Track[]) => {
        dispatch({ type: 'PLAY_NEXT', tracks });
    }, []);

    const addToQueue = useCallback((tracks: Track[]) => {
        dispatch({ type: 'ADD_TO_QUEUE', tracks });
    }, []);

    const insertInQueue = useCallback((tracks: Track[], index: number) => {
        dispatch({ type: 'INSERT_IN_QUEUE', tracks, index });
    }, []);

    const moveInQueue = useCallback((from: number, to: number) => {
        dispatch({ type: 'MOVE_IN_QUEUE', from, to });
    }, []);

    const moveToNext = useCallback((index: number) => {
        dispatch({ type: 'MOVE_NEXT', index });
    }, []);

    const removeFromQueue = useCallback((index: number) => {
        dispatch({ type: 'REMOVE_FROM_QUEUE', index });
    }, []);

    const togglePlayPause = useCallback(() => {
        if (!currentTrackRef.current) {
            return;
        }
        dispatch({ type: 'SET_PLAYING', isPlaying: !isPlayingRef.current });
    }, []);

    const playNext = useCallback(() => {
        dispatch({ type: 'NEXT_TRACK' });
    }, []);

    const playPrevious = useCallback(() => {
        const audio = audioRef.current;
        if (audio && audio.currentTime > 3) {
            audio.currentTime = 0;
            dispatch({ type: 'SET_TIME', currentTime: 0 });
            return;
        }
        dispatch({ type: 'PREV_TRACK' });
    }, []);

    const seek = useCallback((timeSeconds: number) => {
        const audio = audioRef.current;
        if (!audio) {
            return;
        }
        const clamped = Math.max(0, Math.min(timeSeconds, audio.duration || timeSeconds));
        audio.currentTime = clamped;
        dispatch({ type: 'SET_TIME', currentTime: clamped });
    }, []);

    const previewVolume = useCallback((volume: number) => {
        if (audioRef.current) {
            audioRef.current.volume = Math.max(0, Math.min(1, volume));
        }
    }, []);

    const setVolume = useCallback((volume: number) => {
        dispatch({ type: 'SET_VOLUME', volume });
    }, []);

    const toggleMute = useCallback(() => {
        dispatch({ type: 'TOGGLE_MUTE' });
    }, []);

    const toggleShuffle = useCallback(() => {
        dispatch({ type: 'TOGGLE_SHUFFLE' });
    }, []);

    const cycleRepeat = useCallback(() => {
        dispatch({ type: 'CYCLE_REPEAT' });
    }, []);

    const actions = useMemo<PlayerActions>(
        () => ({
            playTrack,
            playQueueIndex,
            queueNext,
            addToQueue,
            insertInQueue,
            moveInQueue,
            moveToNext,
            removeFromQueue,
            togglePlayPause,
            playNext,
            playPrevious,
            seek,
            previewVolume,
            setVolume,
            toggleMute,
            toggleShuffle,
            cycleRepeat,
        }),
        [
            playTrack,
            playQueueIndex,
            queueNext,
            addToQueue,
            insertInQueue,
            moveInQueue,
            moveToNext,
            removeFromQueue,
            togglePlayPause,
            playNext,
            playPrevious,
            seek,
            previewVolume,
            setVolume,
            toggleMute,
            toggleShuffle,
            cycleRepeat,
        ],
    );

    const playbackState = useMemo<PlayerPlaybackState>(
        () => ({
            queue: state.queue,
            currentIndex: state.currentIndex,
            currentTrack,
            isPlaying: state.isPlaying,
            isLoading: state.isLoading,
            shuffle: state.shuffle,
            repeat: state.repeat,
            error: state.error,
        }),
        [
            state.queue,
            state.currentIndex,
            currentTrack,
            state.isPlaying,
            state.isLoading,
            state.shuffle,
            state.repeat,
            state.error,
        ],
    );

    const timeState = useMemo<PlayerTimeState>(
        () => ({
            currentTime: state.currentTime,
            duration: state.duration,
        }),
        [state.currentTime, state.duration],
    );

    const volumeState = useMemo<PlayerVolumeState>(
        () => ({
            volume: state.volume,
            isMuted: state.isMuted,
        }),
        [state.volume, state.isMuted],
    );

    return (
        <PlayerActionsContext.Provider value={actions}>
            <PlayerStateContext.Provider value={playbackState}>
                <PlayerVolumeContext.Provider value={volumeState}>
                    <PlayerTimeContext.Provider value={timeState}>
                        {children}
                    </PlayerTimeContext.Provider>
                </PlayerVolumeContext.Provider>
            </PlayerStateContext.Provider>
        </PlayerActionsContext.Provider>
    );
}

export function usePlayerActions(): PlayerActions {
    const ctx = useContext(PlayerActionsContext);
    if (!ctx) {
        throw new Error('usePlayerActions must be used within a PlayerProvider');
    }
    return ctx;
}

export function usePlayerState(): PlayerPlaybackState {
    const ctx = useContext(PlayerStateContext);
    if (!ctx) {
        throw new Error('usePlayerState must be used within a PlayerProvider');
    }
    return ctx;
}

export function usePlayerTime(): PlayerTimeState {
    const ctx = useContext(PlayerTimeContext);
    if (!ctx) {
        throw new Error('usePlayerTime must be used within a PlayerProvider');
    }
    return ctx;
}

export function usePlayerVolume(): PlayerVolumeState {
    const ctx = useContext(PlayerVolumeContext);
    if (!ctx) {
        throw new Error('usePlayerVolume must be used within a PlayerProvider');
    }
    return ctx;
}
