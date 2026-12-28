import { describe, expect, it } from 'vitest';
import type { Track } from '@/types/media';
import { INITIAL_PLAYER_STATE, playerReducer } from './playerReducer';

const SAMPLE_TRACKS: Track[] = [
    {
        id: 't1',
        sourceId: 'demo',
        title: 'First',
        artist: 'Artist A',
        artistId: 'a1',
        album: 'Album 1',
        albumId: 'al1',
        albumArtist: 'Artist A',
        trackNumber: 1,
        discNumber: 1,
        durationSeconds: 120,
        year: 2010,
        genre: 'Electronic',
        playCount: 1,
        bitrateKbps: 320,
        fileSizeBytes: 1000,
        artworkUrl: null,
    },
    {
        id: 't2',
        sourceId: 'demo',
        title: 'Second',
        artist: 'Artist A',
        artistId: 'a1',
        album: 'Album 1',
        albumId: 'al1',
        albumArtist: 'Artist A',
        trackNumber: 2,
        discNumber: 1,
        durationSeconds: 140,
        year: 2010,
        genre: 'Electronic',
        playCount: 2,
        bitrateKbps: 320,
        fileSizeBytes: 1000,
        artworkUrl: null,
    },
    {
        id: 't3',
        sourceId: 'demo',
        title: 'Third',
        artist: 'Artist A',
        artistId: 'a1',
        album: 'Album 1',
        albumId: 'al1',
        albumArtist: 'Artist A',
        trackNumber: 3,
        discNumber: 1,
        durationSeconds: 160,
        year: 2010,
        genre: 'Electronic',
        playCount: 3,
        bitrateKbps: 320,
        fileSizeBytes: 1000,
        artworkUrl: null,
    },
];

describe('playerReducer', () => {
    it('plays a queue starting at the chosen track index', () => {
        const next = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 1,
        });

        expect(next.currentIndex).toBe(1);
        expect(next.isPlaying).toBe(true);
        expect(next.duration).toBe(140);
    });

    it('advances through queue and respects repeat modes', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 2,
        });

        // Repeat off -> stops at end
        const stopped = playerReducer(state, { type: 'NEXT_TRACK', autoAdvance: true });
        expect(stopped.isPlaying).toBe(false);
        expect(stopped.currentIndex).toBe(2);

        // Repeat all -> wraps to 0
        state = playerReducer(state, { type: 'CYCLE_REPEAT' });
        expect(state.repeat).toBe('all');
        const wrapped = playerReducer(state, { type: 'NEXT_TRACK', autoAdvance: true });
        expect(wrapped.currentIndex).toBe(0);
        expect(wrapped.isPlaying).toBe(true);

        // Repeat one -> stays on same track on autoAdvance
        state = playerReducer(state, { type: 'CYCLE_REPEAT' });
        expect(state.repeat).toBe('one');
        const repeated = playerReducer(state, { type: 'NEXT_TRACK', autoAdvance: true });
        expect(repeated.currentIndex).toBe(2);
        expect(repeated.isPlaying).toBe(true);
    });

    it('moves the current track to the top when shuffle is enabled', () => {
        const playing = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 1,
        });

        const shuffled = playerReducer(playing, { type: 'TOGGLE_SHUFFLE', random: () => 0 });
        expect(shuffled.currentIndex).toBe(0);
        expect(shuffled.queue.map((track) => track.id)).toEqual(['t2', 't3', 't1']);

        const next = playerReducer(shuffled, { type: 'NEXT_TRACK' });
        expect(next.currentIndex).toBe(1);
    });

    it('restores the previous order when shuffle is disabled', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 1,
        });
        state = playerReducer(state, { type: 'TOGGLE_SHUFFLE', random: () => 0 });
        state = playerReducer(state, { type: 'NEXT_TRACK' });

        const restored = playerReducer(state, { type: 'TOGGLE_SHUFFLE' });
        expect(restored.queue).toEqual(SAMPLE_TRACKS);
        expect(restored.currentIndex).toBe(2);
    });

    it('shuffles a newly played queue while shuffle is enabled', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, { type: 'TOGGLE_SHUFFLE' });
        state = playerReducer(state, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 2,
            random: () => 0,
        });

        expect(state.currentIndex).toBe(0);
        expect(state.queue.map((track) => track.id)).toEqual(['t3', 't2', 't1']);
        expect(playerReducer(state, { type: 'TOGGLE_SHUFFLE' }).queue).toEqual(SAMPLE_TRACKS);
    });

    it('jumps within a shuffled queue without reshuffling it', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 1,
        });
        state = playerReducer(state, { type: 'TOGGLE_SHUFFLE', random: () => 0 });

        const jumped = playerReducer(state, { type: 'PLAY_INDEX', index: 2 });
        expect(jumped.queue).toBe(state.queue);
        expect(jumped.currentIndex).toBe(2);
        expect(jumped.duration).toBe(120);
    });

    it('restarts current track on PREV_TRACK when past 3 seconds', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 1,
        });
        state = playerReducer(state, { type: 'SET_TIME', currentTime: 10 });

        const restarted = playerReducer(state, { type: 'PREV_TRACK' });
        expect(restarted.currentIndex).toBe(1);
        expect(restarted.currentTime).toBe(0);

        const previous = playerReducer(restarted, { type: 'PREV_TRACK' });
        expect(previous.currentIndex).toBe(0);
    });

    const ids = (state: { queue: Track[] }) => state.queue.map((track) => track.id);
    const playingFirst = () =>
        playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 0,
        });

    it('inserts and appends tracks around the current one', () => {
        const next = playerReducer(playingFirst(), {
            type: 'PLAY_NEXT',
            tracks: [SAMPLE_TRACKS[2]],
        });
        expect(ids(next)).toEqual(['t1', 't3', 't2', 't3']);

        const added = playerReducer(next, { type: 'ADD_TO_QUEUE', tracks: [SAMPLE_TRACKS[0]] });
        expect(ids(added)).toEqual(['t1', 't3', 't2', 't3', 't1']);
        expect(added.currentIndex).toBe(0);
    });

    it('loads, without playing, a track added to an empty queue', () => {
        const state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'ADD_TO_QUEUE',
            tracks: [SAMPLE_TRACKS[1]],
        });
        expect(state.currentIndex).toBe(0);
        expect(state.isPlaying).toBe(false);
    });

    it('moves an earlier entry to play next, keeping the current track', () => {
        const state = playerReducer(playingFirst(), { type: 'PLAY_INDEX', index: 1 });
        const moved = playerReducer(state, { type: 'MOVE_NEXT', index: 0 });
        expect(ids(moved)).toEqual(['t2', 't1', 't3']);
        expect(moved.currentIndex).toBe(0);
    });

    it('carries on with the following track when the current one is removed', () => {
        const state = playerReducer(playingFirst(), { type: 'REMOVE_FROM_QUEUE', index: 0 });
        expect(ids(state)).toEqual(['t2', 't3']);
        expect(state.currentIndex).toBe(0);
        expect(state.isPlaying).toBe(true);
    });

    it('stops when the last track is removed while current', () => {
        let state = playerReducer(playingFirst(), { type: 'PLAY_INDEX', index: 2 });
        state = playerReducer(state, { type: 'REMOVE_FROM_QUEUE', index: 2 });
        expect(state.currentIndex).toBe(1);
        expect(state.isPlaying).toBe(false);
    });

    it('keeps queue edits when shuffle is disabled', () => {
        let state = playerReducer(playingFirst(), { type: 'TOGGLE_SHUFFLE', random: () => 0 });
        // Shuffled: t1, t3, t2
        state = playerReducer(state, { type: 'PLAY_NEXT', tracks: [SAMPLE_TRACKS[1]] });
        state = playerReducer(state, { type: 'REMOVE_FROM_QUEUE', index: 2 });
        expect(ids(state)).toEqual(['t1', 't2', 't2']);

        const restored = playerReducer(state, { type: 'TOGGLE_SHUFFLE' });
        expect(ids(restored)).toEqual(['t1', 't2', 't2']);
        expect(restored.currentIndex).toBe(0);
    });

    it('inserts several tracks in order, and keeps them together when unshuffled', () => {
        let state = playerReducer(playingFirst(), { type: 'TOGGLE_SHUFFLE', random: () => 0 });
        state = playerReducer(state, { type: 'PLAY_NEXT', tracks: SAMPLE_TRACKS.slice(1) });
        expect(ids(state)).toEqual(['t1', 't2', 't3', 't3', 't2']);

        const restored = playerReducer(state, { type: 'TOGGLE_SHUFFLE' });
        expect(ids(restored)).toEqual(['t1', 't2', 't3', 't2', 't3']);
    });
});

describe('playerReducer queue drag and drop', () => {
    const [a, b, c] = SAMPLE_TRACKS;
    const playing = (index: number) =>
        playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: [a, b, c],
            startIndex: index,
        });

    it('moves an entry without restarting the current track', () => {
        const state = playing(0);
        const moved = playerReducer(state, { type: 'MOVE_IN_QUEUE', from: 0, to: 3 });
        expect(moved.queue).toEqual([b, c, a]);
        expect(moved.currentIndex).toBe(2);
        expect(moved.playId).toBe(state.playId);
    });

    it('keeps the current track when others move past it', () => {
        const moved = playerReducer(playing(1), { type: 'MOVE_IN_QUEUE', from: 2, to: 0 });
        expect(moved.queue).toEqual([c, a, b]);
        expect(moved.currentIndex).toBe(2);
    });

    it('ignores a drop into either gap beside the entry', () => {
        const state = playing(0);
        expect(playerReducer(state, { type: 'MOVE_IN_QUEUE', from: 1, to: 1 })).toBe(state);
        expect(playerReducer(state, { type: 'MOVE_IN_QUEUE', from: 1, to: 2 })).toBe(state);
    });

    it('inserts tracks into a gap', () => {
        const state = playerReducer(playing(1), {
            type: 'INSERT_IN_QUEUE',
            tracks: [c],
            index: 1,
        });
        expect(state.queue).toEqual([a, c, b, c]);
        expect(state.currentIndex).toBe(2);
    });

    it('restores the unshuffled order after a shuffled reorder and insert', () => {
        let state = playerReducer(playing(0), { type: 'TOGGLE_SHUFFLE', random: () => 0.99 });
        state = playerReducer(state, { type: 'MOVE_IN_QUEUE', from: 2, to: 1 });
        state = playerReducer(state, { type: 'INSERT_IN_QUEUE', tracks: [a], index: 2 });
        expect(state.queue).toEqual([a, c, a, b]);
        state = playerReducer(state, { type: 'TOGGLE_SHUFFLE' });
        expect(state.queue).toEqual([a, b, c, a]);
        expect(state.currentIndex).toBe(0);
    });
});
