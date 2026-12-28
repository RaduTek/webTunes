import type { Album, Artist, Genre, Playlist, Track } from './media';

export type MediaSourceType = 'jellyfin' | 'demo';

export interface SourceConnectionConfig {
    id: string;
    type: MediaSourceType;
    name: string;
    serverUrl?: string;
    userId?: string;
    username?: string;
    accessToken?: string;
    deviceId?: string;
}

export interface JellyfinCredentials {
    serverUrl: string;
    username: string;
    password: string;
    displayName?: string;
}

export type SortField =
    'title' | 'artist' | 'album' | 'genre' | 'duration' | 'plays' | 'trackNumber';
export type SortDirection = 'asc' | 'desc';

export interface MediaQueryOptions {
    search?: string;
    sortBy?: SortField;
    sortDirection?: SortDirection;
    artistId?: string;
    albumId?: string;
    genre?: string;
}

export interface AlbumDetailResult {
    album: Album;
    tracks: Track[];
}

export interface ArtistDetailResult {
    artist: Artist;
    albums: Album[];
    tracks: Track[];
}

export type PlaybackReportEvent = 'start' | 'progress' | 'stop';

export interface MediaSourceProvider {
    readonly id: string;
    readonly type: MediaSourceType;
    readonly name: string;

    isAuthenticated(): boolean;
    getTracks(options?: MediaQueryOptions): Promise<Track[]>;
    getAlbums(options?: MediaQueryOptions): Promise<Album[]>;
    getAlbumDetail(albumId: string): Promise<AlbumDetailResult>;
    getArtists(options?: MediaQueryOptions): Promise<Artist[]>;
    getArtistDetail(artistId: string): Promise<ArtistDetailResult>;
    getGenres(): Promise<Genre[]>;
    getPlaylists(): Promise<Playlist[]>;
    getPlaylistTracks(playlistId: string): Promise<Track[]>;
    getStreamUrl(track: Track): string;
    fetchStreamBlobUrl?(track: Track, signal?: AbortSignal): Promise<string>;
    reportPlaybackState?(
        track: Track,
        event: PlaybackReportEvent,
        positionSeconds: number,
        isPaused: boolean,
    ): Promise<void>;
}
