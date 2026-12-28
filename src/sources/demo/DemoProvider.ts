import type { Album, Artist, Genre, Playlist, Track } from '@/types/media';
import type {
    AlbumDetailResult,
    ArtistDetailResult,
    MediaQueryOptions,
    MediaSourceProvider,
} from '@/types/source';
import { getDemoTrackAudioUrl } from './demoAudio';
import {
    DEMO_ALBUMS,
    DEMO_ARTISTS,
    DEMO_PLAYLISTS,
    DEMO_PLAYLIST_TRACK_MAP,
    DEMO_SOURCE_ID,
    DEMO_TRACKS,
} from './demoCatalog';

function matchesSearch(haystack: string[], query?: string): boolean {
    if (!query || !query.trim()) {
        return true;
    }
    const needle = query.trim().toLowerCase();
    return haystack.some((field) => field.toLowerCase().includes(needle));
}

export class DemoProvider implements MediaSourceProvider {
    readonly id = DEMO_SOURCE_ID;
    readonly type = 'demo' as const;
    readonly name = 'Demo Library';

    isAuthenticated(): boolean {
        return true;
    }

    async getTracks(options?: MediaQueryOptions): Promise<Track[]> {
        return DEMO_TRACKS.filter((track) => {
            if (options?.artistId && track.artistId !== options.artistId) {
                return false;
            }
            if (options?.albumId && track.albumId !== options.albumId) {
                return false;
            }
            if (options?.genre && track.genre.toLowerCase() !== options.genre.toLowerCase()) {
                return false;
            }
            return matchesSearch(
                [track.title, track.artist, track.album, track.genre],
                options?.search,
            );
        });
    }

    async getAlbums(options?: MediaQueryOptions): Promise<Album[]> {
        return DEMO_ALBUMS.filter((album) => {
            if (options?.artistId && album.artistId !== options.artistId) {
                return false;
            }
            if (options?.genre && album.genre.toLowerCase() !== options.genre.toLowerCase()) {
                return false;
            }
            return matchesSearch([album.title, album.artist, album.genre], options?.search);
        });
    }

    async getAlbumDetail(albumId: string): Promise<AlbumDetailResult> {
        const album = DEMO_ALBUMS.find((item) => item.id === albumId);
        if (!album) {
            throw new Error(`Demo album not found: ${albumId}`);
        }
        const tracks = DEMO_TRACKS.filter((track) => track.albumId === albumId).sort(
            (a, b) => a.trackNumber - b.trackNumber,
        );
        return { album, tracks };
    }

    async getArtists(options?: MediaQueryOptions): Promise<Artist[]> {
        return DEMO_ARTISTS.filter((artist) => matchesSearch([artist.name], options?.search));
    }

    async getArtistDetail(artistId: string): Promise<ArtistDetailResult> {
        const artist = DEMO_ARTISTS.find((item) => item.id === artistId);
        if (!artist) {
            throw new Error(`Demo artist not found: ${artistId}`);
        }
        const albums = DEMO_ALBUMS.filter((album) => album.artistId === artistId);
        const tracks = DEMO_TRACKS.filter((track) => track.artistId === artistId);
        return { artist, albums, tracks };
    }

    async getGenres(): Promise<Genre[]> {
        const map = new Map<string, { trackCount: number; albumIds: Set<string> }>();
        for (const track of DEMO_TRACKS) {
            const name = track.genre || 'Unknown';
            const existing = map.get(name) ?? { trackCount: 0, albumIds: new Set<string>() };
            existing.trackCount += 1;
            existing.albumIds.add(track.albumId);
            map.set(name, existing);
        }

        return Array.from(map.entries())
            .map(([name, info]) => ({
                name,
                trackCount: info.trackCount,
                albumCount: info.albumIds.size,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }

    async getPlaylists(): Promise<Playlist[]> {
        return [...DEMO_PLAYLISTS];
    }

    async getPlaylistTracks(playlistId: string): Promise<Track[]> {
        const ids = DEMO_PLAYLIST_TRACK_MAP[playlistId] ?? [];
        return ids
            .map((id) => DEMO_TRACKS.find((track) => track.id === id))
            .filter((track): track is Track => Boolean(track));
    }

    getStreamUrl(track: Track): string {
        return getDemoTrackAudioUrl(track.id, track.durationSeconds);
    }
}
