import { describe, expect, it } from 'vitest';
import { createDemoWavBuffer } from './demoAudio';
import { DemoProvider } from './DemoProvider';

describe('DemoProvider', () => {
    const provider = new DemoProvider();

    it('returns full demo catalog and filters by search and genre', async () => {
        const allTracks = await provider.getTracks();
        expect(allTracks.length).toBeGreaterThanOrEqual(18);

        const filtered = await provider.getTracks({ search: 'Nordic Tape' });
        expect(filtered.length).toBe(6);
        expect(filtered.every((track) => track.artist === 'Nordic Tape')).toBe(true);

        const ambient = await provider.getTracks({ genre: 'Ambient' });
        expect(ambient.length).toBe(6);
    });

    it('returns albums, artists, genres, and playlists', async () => {
        const [albums, artists, genres, playlists] = await Promise.all([
            provider.getAlbums(),
            provider.getArtists(),
            provider.getGenres(),
            provider.getPlaylists(),
        ]);

        expect(albums.length).toBe(6);
        expect(artists.length).toBe(5);
        expect(genres.length).toBeGreaterThanOrEqual(4);
        expect(playlists.length).toBe(3);

        const detail = await provider.getAlbumDetail(albums[0].id);
        expect(detail.album.id).toBe(albums[0].id);
        expect(detail.tracks.length).toBe(3);
    });

    it('generates a valid RIFF WAVE header for synthesized demo audio', () => {
        const buffer = createDemoWavBuffer('track-mg-1', 1);
        const bytes = new Uint8Array(buffer);
        const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
        const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
        expect(header).toBe('RIFF');
        expect(wave).toBe('WAVE');
        expect(buffer.byteLength).toBeGreaterThan(44);
    });
});
