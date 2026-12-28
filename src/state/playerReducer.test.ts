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

    it('picks a different track when shuffle is enabled', () => {
        let state = playerReducer(INITIAL_PLAYER_STATE, {
            type: 'PLAY_QUEUE',
            queue: SAMPLE_TRACKS,
            startIndex: 0,
        });
        state = playerReducer(state, { type: 'TOGGLE_SHUFFLE' });

        const shuffled = playerReducer(state, { type: 'NEXT_TRACK', randomValue: 0.5 });
        expect(shuffled.currentIndex).not.toBe(0);
        expect(shuffled.isPlaying).toBe(true);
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
});
