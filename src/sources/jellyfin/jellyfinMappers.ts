import type { Album, Artist, Genre, Playlist, Track } from '@/types/media';
import type { JellyfinBaseItemDto, JellyfinClient } from './JellyfinClient';

const TICKS_PER_SECOND = 10_000_000;

export function ticksToSeconds(ticks?: number): number {
    if (!ticks || ticks <= 0) {
        return 0;
    }
    return Math.round((ticks / TICKS_PER_SECOND) * 100) / 100;
}

export function mapJellyfinTrack(
    item: JellyfinBaseItemDto,
    sourceId: string,
    client: JellyfinClient,
): Track {
    const primaryArtist = item.ArtistItems?.[0];
    const artistName =
        item.Artists?.join(', ') || primaryArtist?.Name || item.AlbumArtist || 'Unknown Artist';
    const albumArtist =
        item.AlbumArtist || item.AlbumArtists?.[0]?.Name || primaryArtist?.Name || artistName;
    const mediaSource = item.MediaSources?.[0];

    let artworkUrl: string | null = null;
    if (item.ImageTags?.Primary) {
        artworkUrl = client.buildImageUrl(item.Id, item.ImageTags.Primary, 300);
    } else if (item.AlbumId && item.AlbumPrimaryImageTag) {
        artworkUrl = client.buildImageUrl(item.AlbumId, item.AlbumPrimaryImageTag, 300);
    } else if (item.AlbumId) {
        artworkUrl = client.buildImageUrl(item.AlbumId, undefined, 300);
    }

    return {
        id: item.Id,
        sourceId,
        title: item.Name || 'Untitled Track',
        artist: artistName,
        artistId: primaryArtist?.Id || item.AlbumArtists?.[0]?.Id || '',
        album: item.Album || 'Unknown Album',
        albumId: item.AlbumId || '',
        albumArtist,
        trackNumber: item.IndexNumber ?? 0,
        discNumber: item.ParentIndexNumber ?? 1,
        durationSeconds: ticksToSeconds(item.RunTimeTicks),
        year: item.ProductionYear ?? null,
        genre: item.Genres?.[0] || '',
        playCount: item.UserData?.PlayCount ?? 0,
        bitrateKbps: mediaSource?.Bitrate ? Math.round(mediaSource.Bitrate / 1000) : null,
        fileSizeBytes: mediaSource?.Size ?? null,
        artworkUrl,
    };
}

export function mapJellyfinAlbum(
    item: JellyfinBaseItemDto,
    sourceId: string,
    client: JellyfinClient,
): Album {
    const albumArtist = item.AlbumArtists?.[0];
    const artistName =
        item.AlbumArtist || albumArtist?.Name || item.Artists?.[0] || 'Unknown Artist';

    return {
        id: item.Id,
        sourceId,
        title: item.Name || 'Untitled Album',
        artist: artistName,
        artistId: albumArtist?.Id || item.ArtistItems?.[0]?.Id || '',
        year: item.ProductionYear ?? null,
        genre: item.Genres?.[0] || '',
        trackCount: item.ChildCount ?? item.SongCount ?? 0,
        durationSeconds: ticksToSeconds(item.RunTimeTicks),
        artworkUrl: item.ImageTags?.Primary
            ? client.buildImageUrl(item.Id, item.ImageTags.Primary, 320)
            : null,
    };
}

export function mapJellyfinArtist(
    item: JellyfinBaseItemDto,
    sourceId: string,
    client: JellyfinClient,
): Artist {
    return {
        id: item.Id,
        sourceId,
        name: item.Name || 'Unknown Artist',
        albumCount: item.AlbumCount ?? 0,
        trackCount: item.SongCount ?? 0,
        artworkUrl: item.ImageTags?.Primary
            ? client.buildImageUrl(item.Id, item.ImageTags.Primary, 240)
            : null,
    };
}

export function mapJellyfinGenre(item: JellyfinBaseItemDto): Genre {
    return {
        name: item.Name || 'Unknown Genre',
        trackCount: item.SongCount ?? 0,
        albumCount: item.AlbumCount ?? 0,
    };
}

export function mapJellyfinPlaylist(item: JellyfinBaseItemDto, sourceId: string): Playlist {
    return {
        id: item.Id,
        sourceId,
        name: item.Name || 'Untitled Playlist',
        trackCount: item.ChildCount ?? 0,
        durationSeconds: ticksToSeconds(item.RunTimeTicks),
        description: item.Overview || '',
    };
}
