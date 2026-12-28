import type { Album, Artist, Genre, Playlist, Track } from '@/types/media';
import type {
    AlbumDetailResult,
    ArtistDetailResult,
    MediaQueryOptions,
    MediaSourceProvider,
    PlaybackReportEvent,
    SourceConnectionConfig,
    StreamSource,
    TrackDetails,
} from '@/types/source';
import { JellyfinClient } from './JellyfinClient';
import {
    mapJellyfinAlbum,
    mapJellyfinArtist,
    mapJellyfinGenre,
    mapJellyfinPlaylist,
    mapJellyfinTrack,
} from './jellyfinMappers';

export class JellyfinProvider implements MediaSourceProvider {
    readonly id: string;
    readonly type = 'jellyfin' as const;
    readonly name: string;

    private readonly client: JellyfinClient;
    private readonly config: SourceConnectionConfig;

    constructor(config: SourceConnectionConfig) {
        this.id = config.id;
        this.name = config.name;
        this.config = config;
        this.client = new JellyfinClient({
            serverUrl: config.serverUrl ?? '',
            deviceId: config.deviceId ?? 'webtunes-browser',
            userId: config.userId,
            accessToken: config.accessToken,
        });
    }

    isAuthenticated(): boolean {
        return Boolean(this.config.serverUrl && this.config.userId && this.config.accessToken);
    }

    async getTracks(options?: MediaQueryOptions): Promise<Track[]> {
        const response = await this.client.getItems({
            IncludeItemTypes: 'Audio',
            Recursive: true,
            Fields: 'MediaSources,Genres,PrimaryImageAspectRatio',
            SortBy: 'AlbumArtist,Album,ParentIndexNumber,IndexNumber,SortName',
            SortOrder: 'Ascending',
            SearchTerm: options?.search,
            ArtistIds: options?.artistId,
            ParentId: options?.albumId,
            Genres: options?.genre,
            Limit: 1000,
        });

        return response.Items.map((item) => mapJellyfinTrack(item, this.id, this.client));
    }

    async getAlbums(options?: MediaQueryOptions): Promise<Album[]> {
        const response = await this.client.getItems({
            IncludeItemTypes: 'MusicAlbum',
            Recursive: true,
            Fields: 'Genres,ChildCount,PrimaryImageAspectRatio',
            SortBy: 'SortName',
            SortOrder: 'Ascending',
            SearchTerm: options?.search,
            ArtistIds: options?.artistId,
            Genres: options?.genre,
            Limit: 500,
        });

        return response.Items.map((item) => mapJellyfinAlbum(item, this.id, this.client));
    }

    async getAlbumDetail(albumId: string): Promise<AlbumDetailResult> {
        const [albumDto, tracksResponse] = await Promise.all([
            this.client.getItemById(albumId),
            this.client.getItems({
                IncludeItemTypes: 'Audio',
                ParentId: albumId,
                Recursive: true,
                Fields: 'MediaSources,Genres',
                SortBy: 'ParentIndexNumber,IndexNumber,SortName',
                SortOrder: 'Ascending',
            }),
        ]);

        const album = mapJellyfinAlbum(albumDto, this.id, this.client);
        const tracks = tracksResponse.Items.map((item) =>
            mapJellyfinTrack(item, this.id, this.client),
        );

        return { album, tracks };
    }

    async getArtists(options?: MediaQueryOptions): Promise<Artist[]> {
        const response = await this.client.getAlbumArtists(options?.search);
        return response.Items.map((item) => mapJellyfinArtist(item, this.id, this.client));
    }

    async getArtistDetail(artistId: string): Promise<ArtistDetailResult> {
        const [artistDto, albums, tracks] = await Promise.all([
            this.client.getItemById(artistId),
            this.getAlbums({ artistId }),
            this.getTracks({ artistId }),
        ]);

        const artist = mapJellyfinArtist(artistDto, this.id, this.client);
        return { artist, albums, tracks };
    }

    async getGenres(): Promise<Genre[]> {
        const response = await this.client.getMusicGenres();
        return response.Items.map(mapJellyfinGenre);
    }

    async getPlaylists(): Promise<Playlist[]> {
        const response = await this.client.getItems({
            IncludeItemTypes: 'Playlist',
            Recursive: true,
            Fields: 'Overview,ChildCount',
            SortBy: 'SortName',
            SortOrder: 'Ascending',
        });

        return response.Items.map((item) => mapJellyfinPlaylist(item, this.id));
    }

    async getPlaylistTracks(playlistId: string): Promise<Track[]> {
        const response = await this.client.getPlaylistItems(playlistId);
        return response.Items.filter((item) => item.Type === 'Audio').map((item) =>
            mapJellyfinTrack(item, this.id, this.client),
        );
    }

    async resolveStreamUrl(track: Track): Promise<StreamSource> {
        return { url: this.client.buildStreamUrl(track.id) };
    }

    async getTrackDetails(track: Track): Promise<TrackDetails> {
        const [item, lyrics] = await Promise.all([
            this.client.getItemById(track.id),
            // Servers answer 404 for a song without lyrics
            this.client.getLyrics(track.id).catch(() => null),
        ]);
        const media = item.MediaSources?.[0];
        const audio = media?.MediaStreams?.find((stream) => stream.Type === 'Audio');
        const text = lyrics?.Lyrics?.map((line) => line.Text ?? '')
            .join('\n')
            .trim();
        const bitrate = audio?.BitRate ?? media?.Bitrate;
        return {
            location: media?.Path ?? null,
            lyrics: text || null,
            container: media?.Container ?? null,
            codec: audio?.Codec?.toUpperCase() ?? null,
            bitrateKbps: bitrate ? Math.round(bitrate / 1000) : null,
            sampleRateHz: audio?.SampleRate ?? null,
            bitsPerSample: audio?.BitDepth ?? null,
            channels: audio?.Channels ?? null,
            fileSizeBytes: media?.Size ?? null,
        };
    }

    async fetchStreamBlobUrl(track: Track, signal?: AbortSignal): Promise<string> {
        return this.client.fetchAudioBlobUrl(track.id, signal);
    }

    async reportPlaybackState(
        track: Track,
        event: PlaybackReportEvent,
        positionSeconds: number,
        isPaused: boolean,
    ): Promise<void> {
        const endpointMap = {
            start: '/Sessions/Playing',
            progress: '/Sessions/Playing/Progress',
            stop: '/Sessions/Playing/Stopped',
        } as const;

        try {
            await this.client.reportPlayback(
                endpointMap[event],
                track.id,
                positionSeconds,
                isPaused,
            );
        } catch {
            // Non-fatal: playback continues even if progress reporting fails.
        }
    }
}
