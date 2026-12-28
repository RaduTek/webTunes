import type { Album, Artist, Genre, Playlist, Track } from '@/types/media';
import type {
    AlbumDetailResult,
    ArtistDetailResult,
    MediaQueryOptions,
    MediaSourceProvider,
    MediaSourceType,
    StreamSource,
    TrackDetails,
} from '@/types/source';

export interface Catalog {
    tracks: Track[];
    albums: Album[];
    artists: Artist[];
}

function matchesSearch(haystack: string[], query?: string): boolean {
    if (!query || !query.trim()) {
        return true;
    }
    const needle = query.trim().toLowerCase();
    return haystack.some((field) => field.toLowerCase().includes(needle));
}

/** A source that holds its whole library in memory and answers queries from it. */
export abstract class CatalogProvider implements MediaSourceProvider {
    abstract readonly id: string;
    abstract readonly type: MediaSourceType;
    abstract readonly name: string;

    protected abstract loadCatalog(): Promise<Catalog>;
    abstract resolveStreamUrl(track: Track, signal?: AbortSignal): Promise<StreamSource>;
    abstract getPlaylists(): Promise<Playlist[]>;
    abstract getTrackDetails(track: Track): Promise<TrackDetails>;
    abstract getPlaylistTracks(playlistId: string): Promise<Track[]>;

    isAuthenticated(): boolean {
        return true;
    }

    async getTracks(options?: MediaQueryOptions): Promise<Track[]> {
        const { tracks } = await this.loadCatalog();
        return tracks.filter((track) => {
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
        const { albums } = await this.loadCatalog();
        return albums.filter((album) => {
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
        const { albums, tracks } = await this.loadCatalog();
        const album = albums.find((item) => item.id === albumId);
        if (!album) {
            throw new Error('Album not found.');
        }
        return {
            album,
            tracks: tracks
                .filter((track) => track.albumId === albumId)
                .sort((a, b) => a.discNumber - b.discNumber || a.trackNumber - b.trackNumber),
        };
    }

    async getArtists(options?: MediaQueryOptions): Promise<Artist[]> {
        const { artists } = await this.loadCatalog();
        return artists.filter((artist) => matchesSearch([artist.name], options?.search));
    }

    async getArtistDetail(artistId: string): Promise<ArtistDetailResult> {
        const { artists, albums, tracks } = await this.loadCatalog();
        const artist = artists.find((item) => item.id === artistId);
        if (!artist) {
            throw new Error('Artist not found.');
        }
        return {
            artist,
            albums: albums.filter((album) => album.artistId === artistId),
            tracks: tracks.filter((track) => track.artistId === artistId),
        };
    }

    async getGenres(): Promise<Genre[]> {
        const { tracks } = await this.loadCatalog();
        const map = new Map<string, { trackCount: number; albumIds: Set<string> }>();
        for (const track of tracks) {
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
}
