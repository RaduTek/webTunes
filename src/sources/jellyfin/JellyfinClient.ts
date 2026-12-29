export interface JellyfinPublicSystemInfo {
    ServerName?: string;
    Version?: string;
    Id?: string;
}

export interface JellyfinAuthResponse {
    AccessToken: string;
    ServerId?: string;
    User: {
        Id: string;
        Name: string;
    };
}

export interface JellyfinBaseItemDto {
    Id: string;
    Name?: string;
    Type?: string;
    Artists?: string[];
    ArtistItems?: Array<{ Id: string; Name: string }>;
    AlbumArtist?: string;
    AlbumArtists?: Array<{ Id: string; Name: string }>;
    Album?: string;
    AlbumId?: string;
    IndexNumber?: number;
    ParentIndexNumber?: number;
    RunTimeTicks?: number;
    ProductionYear?: number;
    Genres?: string[];
    UserData?: {
        PlayCount?: number;
    };
    MediaSources?: Array<{
        Bitrate?: number;
        Size?: number;
        Container?: string;
        Path?: string;
        MediaStreams?: Array<{
            Type?: string;
            Codec?: string;
            BitRate?: number;
            SampleRate?: number;
            BitDepth?: number;
            Channels?: number;
        }>;
    }>;
    ImageTags?: {
        Primary?: string;
    };
    AlbumPrimaryImageTag?: string;
    ChildCount?: number;
    SongCount?: number;
    AlbumCount?: number;
    Overview?: string;
}

export interface JellyfinItemsResponse {
    Items: JellyfinBaseItemDto[];
    TotalRecordCount: number;
}

export interface JellyfinLyricsResponse {
    Lyrics?: Array<{ Text?: string }>;
}

export interface JellyfinClientConfig {
    serverUrl: string;
    deviceId: string;
    userId?: string;
    accessToken?: string;
}

const CLIENT_NAME = 'webTunes';
const CLIENT_VERSION = '0.1.0';
const DEVICE_NAME = 'Web Browser';

export function normalizeServerUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
        return '';
    }
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return withProtocol.replace(/\/+$/, '');
}

export function buildJellyfinAuthHeader(deviceId: string, accessToken?: string): string {
    const parts = [
        `Client="${CLIENT_NAME}"`,
        `Device="${DEVICE_NAME}"`,
        `DeviceId="${deviceId}"`,
        `Version="${CLIENT_VERSION}"`,
    ];
    if (accessToken) {
        parts.push(`Token="${accessToken}"`);
    }
    return `MediaBrowser ${parts.join(', ')}`;
}

export class JellyfinClient {
    private readonly serverUrl: string;
    private readonly deviceId: string;
    private readonly userId?: string;
    private readonly accessToken?: string;

    constructor(config: JellyfinClientConfig) {
        this.serverUrl = normalizeServerUrl(config.serverUrl);
        this.deviceId = config.deviceId;
        this.userId = config.userId;
        this.accessToken = config.accessToken;
    }

    private getHeaders(includeJsonContentType = false): Record<string, string> {
        const headers: Record<string, string> = {
            Authorization: buildJellyfinAuthHeader(this.deviceId, this.accessToken),
            Accept: 'application/json',
        };
        if (includeJsonContentType) {
            headers['Content-Type'] = 'application/json';
        }
        return headers;
    }

    private async request<T>(path: string, init?: RequestInit): Promise<T> {
        const url = `${this.serverUrl}${path}`;
        const response = await fetch(url, {
            ...init,
            headers: {
                ...this.getHeaders(Boolean(init?.body)),
                ...(init?.headers as Record<string, string> | undefined),
            },
        });

        if (!response.ok) {
            const detail = await response.text().catch(() => '');
            throw new Error(
                `Jellyfin request failed (${response.status} ${response.statusText})${detail ? `: ${detail.slice(0, 140)}` : ''}`,
            );
        }

        if (response.status === 204) {
            return undefined as T;
        }
        return (await response.json()) as T;
    }

    async getPublicSystemInfo(signal?: AbortSignal): Promise<JellyfinPublicSystemInfo> {
        return this.request<JellyfinPublicSystemInfo>('/System/Info/Public', { signal });
    }

    async authenticateByName(username: string, password: string): Promise<JellyfinAuthResponse> {
        return this.request<JellyfinAuthResponse>('/Users/AuthenticateByName', {
            method: 'POST',
            body: JSON.stringify({
                Username: username,
                Pw: password,
            }),
        });
    }

    async getItems(
        params: Record<string, string | number | boolean | undefined>,
    ): Promise<JellyfinItemsResponse> {
        if (!this.userId) {
            throw new Error('Jellyfin userId is required to fetch library items.');
        }
        const searchParams = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== '') {
                searchParams.set(key, String(value));
            }
        }
        return this.request<JellyfinItemsResponse>(
            `/Users/${encodeURIComponent(this.userId)}/Items?${searchParams.toString()}`,
        );
    }

    async getItemById(itemId: string): Promise<JellyfinBaseItemDto> {
        if (!this.userId) {
            throw new Error('Jellyfin userId is required to fetch item details.');
        }
        return this.request<JellyfinBaseItemDto>(
            `/Users/${encodeURIComponent(this.userId)}/Items/${encodeURIComponent(itemId)}`,
        );
    }

    async getLyrics(itemId: string): Promise<JellyfinLyricsResponse> {
        return this.request<JellyfinLyricsResponse>(`/Audio/${encodeURIComponent(itemId)}/Lyrics`);
    }

    async getAlbumArtists(searchTerm?: string): Promise<JellyfinItemsResponse> {
        const searchParams = new URLSearchParams({
            UserId: this.userId ?? '',
            Recursive: 'true',
            SortBy: 'SortName',
            SortOrder: 'Ascending',
            Fields: 'Overview,ItemCounts',
        });
        if (searchTerm) {
            searchParams.set('SearchTerm', searchTerm);
        }
        return this.request<JellyfinItemsResponse>(
            `/Artists/AlbumArtists?${searchParams.toString()}`,
        );
    }

    async getMusicGenres(): Promise<JellyfinItemsResponse> {
        const searchParams = new URLSearchParams({
            UserId: this.userId ?? '',
            Recursive: 'true',
            SortBy: 'SortName',
            SortOrder: 'Ascending',
            Fields: 'ItemCounts',
        });
        return this.request<JellyfinItemsResponse>(`/MusicGenres?${searchParams.toString()}`);
    }

    async getPlaylistItems(playlistId: string): Promise<JellyfinItemsResponse> {
        const searchParams = new URLSearchParams({
            UserId: this.userId ?? '',
            Fields: 'MediaSources,Genres,Overview,PrimaryImageAspectRatio',
        });
        return this.request<JellyfinItemsResponse>(
            `/Playlists/${encodeURIComponent(playlistId)}/Items?${searchParams.toString()}`,
        );
    }

    buildStreamUrl(itemId: string, includeQueryToken = true): string {
        const params = new URLSearchParams({
            UserId: this.userId ?? '',
            DeviceId: this.deviceId,
            MaxStreamingBitrate: '140000000',
            Container: 'opus,webm|opus,mp3,aac,m4a|aac,m4b|aac,flac,webma,webm|webma,wav,ogg',
            TranscodingContainer: 'mp3',
            TranscodingProtocol: 'http',
            AudioCodec: 'mp3',
        });
        if (includeQueryToken && this.accessToken) {
            params.set('ApiKey', this.accessToken);
        }
        return `${this.serverUrl}/Audio/${encodeURIComponent(itemId)}/universal?${params.toString()}`;
    }

    async fetchAudioBlobUrl(itemId: string, signal?: AbortSignal): Promise<string> {
        const url = this.buildStreamUrl(itemId, false);
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                Authorization: buildJellyfinAuthHeader(this.deviceId, this.accessToken),
            },
            signal,
        });

        if (!response.ok) {
            throw new Error(
                `Authenticated audio request failed (${response.status} ${response.statusText})`,
            );
        }

        const blob = await response.blob();
        return URL.createObjectURL(blob);
    }

    buildImageUrl(itemId: string, tag?: string, maxWidth = 300): string | null {
        if (!itemId) {
            return null;
        }
        const params = new URLSearchParams({
            maxWidth: String(maxWidth),
            quality: '90',
        });
        if (tag) {
            params.set('tag', tag);
        }
        return `${this.serverUrl}/Items/${encodeURIComponent(itemId)}/Images/Primary?${params.toString()}`;
    }

    async reportPlayback(
        endpoint: '/Sessions/Playing' | '/Sessions/Playing/Progress' | '/Sessions/Playing/Stopped',
        itemId: string,
        positionSeconds: number,
        isPaused: boolean,
    ): Promise<void> {
        const positionTicks = Math.max(0, Math.floor(positionSeconds * 10_000_000));
        await this.request<void>(endpoint, {
            method: 'POST',
            body: JSON.stringify({
                ItemId: itemId,
                PositionTicks: positionTicks,
                IsPaused: isPaused,
                PlayMethod: 'DirectStream',
            }),
        });
    }
}
