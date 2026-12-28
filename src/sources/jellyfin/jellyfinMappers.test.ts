import { describe, expect, it } from 'vitest';
import { JellyfinClient } from './JellyfinClient';
import {
    mapJellyfinAlbum,
    mapJellyfinArtist,
    mapJellyfinPlaylist,
    mapJellyfinTrack,
    ticksToSeconds,
} from './jellyfinMappers';

describe('jellyfinMappers', () => {
    const client = new JellyfinClient({
        serverUrl: 'https://jellyfin.example.com',
        deviceId: 'test-device',
        userId: 'user-1',
        accessToken: 'secret-token',
    });

    it('converts Jellyfin RunTimeTicks to seconds', () => {
        expect(ticksToSeconds(2_150_000_000)).toBe(215);
        expect(ticksToSeconds(0)).toBe(0);
        expect(ticksToSeconds(undefined)).toBe(0);
    });

    it('maps a Jellyfin audio item into a Track', () => {
        const track = mapJellyfinTrack(
            {
                Id: 'item-123',
                Name: 'Midnight City',
                Artists: ['M83'],
                ArtistItems: [{ Id: 'art-1', Name: 'M83' }],
                Album: "Hurry Up, We're Dreaming",
                AlbumId: 'alb-1',
                AlbumPrimaryImageTag: 'imgtag-9',
                IndexNumber: 2,
                ParentIndexNumber: 1,
                RunTimeTicks: 2_430_000_000,
                ProductionYear: 2011,
                Genres: ['Electronic'],
                UserData: { PlayCount: 17 },
                MediaSources: [{ Bitrate: 320000, Size: 9_600_000 }],
            },
            'jf-1',
            client,
        );

        expect(track).toEqual({
            id: 'item-123',
            sourceId: 'jf-1',
            title: 'Midnight City',
            artist: 'M83',
            artistId: 'art-1',
            album: "Hurry Up, We're Dreaming",
            albumId: 'alb-1',
            albumArtist: 'M83',
            trackNumber: 2,
            discNumber: 1,
            durationSeconds: 243,
            year: 2011,
            genre: 'Electronic',
            playCount: 17,
            bitrateKbps: 320,
            fileSizeBytes: 9_600_000,
            artworkUrl:
                'https://jellyfin.example.com/Items/alb-1/Images/Primary?maxWidth=300&quality=90&tag=imgtag-9',
        });
    });

    it('maps albums, artists, and playlists', () => {
        const album = mapJellyfinAlbum(
            {
                Id: 'alb-2',
                Name: 'Discovery',
                AlbumArtist: 'Daft Punk',
                AlbumArtists: [{ Id: 'art-dp', Name: 'Daft Punk' }],
                ProductionYear: 2001,
                Genres: ['House'],
                ChildCount: 14,
                RunTimeTicks: 36_000_000_000,
                ImageTags: { Primary: 'tag-1' },
            },
            'jf-1',
            client,
        );
        expect(album.title).toBe('Discovery');
        expect(album.trackCount).toBe(14);
        expect(album.artworkUrl).toContain('/Items/alb-2/Images/Primary');

        const artist = mapJellyfinArtist(
            { Id: 'art-dp', Name: 'Daft Punk', AlbumCount: 4, SongCount: 52 },
            'jf-1',
            client,
        );
        expect(artist.albumCount).toBe(4);
        expect(artist.trackCount).toBe(52);

        const playlist = mapJellyfinPlaylist(
            { Id: 'pl-1', Name: 'Roadtrip', ChildCount: 22, Overview: 'Highway songs' },
            'jf-1',
        );
        expect(playlist.name).toBe('Roadtrip');
        expect(playlist.trackCount).toBe(22);
    });
});
