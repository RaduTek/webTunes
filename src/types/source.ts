import type { Album, Artist, Genre, Playlist, Track } from './media';

export type MediaSourceType = 'jellyfin' | 'demo' | 'local';

export interface SourceConnectionConfig {
    id: string;
    type: MediaSourceType;
    name: string;
    serverUrl?: string;
    userId?: string;
    username?: string;
    accessToken?: string;
    deviceId?: string;
    /** Local folders only: what the last scan found, and when. */
    trackCount?: number;
    skippedCount?: number;
    scannedAt?: number;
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

/** What is only known about a track by looking at its file, fetched when asked for. */
export interface TrackDetails {
    /** Where the file is, if the source says. */
    location: string | null;
    lyrics: string | null;
    container: string | null;
    codec: string | null;
    bitrateKbps: number | null;
    sampleRateHz: number | null;
    bitsPerSample: number | null;
    channels: number | null;
    fileSizeBytes: number | null;
}

export interface StreamSource {
    url: string;
    /** Frees the URL once it is no longer playing. */
    release?: () => void;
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
    resolveStreamUrl(track: Track, signal?: AbortSignal): Promise<StreamSource>;
    getTrackDetails(track: Track): Promise<TrackDetails>;
    fetchStreamBlobUrl?(track: Track, signal?: AbortSignal): Promise<string>;
    reportPlaybackState?(
        track: Track,
        event: PlaybackReportEvent,
        positionSeconds: number,
        isPaused: boolean,
    ): Promise<void>;
}
