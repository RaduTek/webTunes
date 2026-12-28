import type { Catalog } from '@/sources/CatalogProvider';
import type { Album, Artist, Track } from '@/types/media';
import type { StoredTrack } from './localStore';

/** Derives the albums and artists of a scanned library, and puts everything in order. */
export function buildCatalog(stored: StoredTrack[], artworkUrls: Map<string, string>): Catalog {
    const tracks: Track[] = [...stored]
        .sort(
            (a, b) =>
                a.albumArtist.localeCompare(b.albumArtist) ||
                a.album.localeCompare(b.album) ||
                a.discNumber - b.discNumber ||
                a.trackNumber - b.trackNumber ||
                a.title.localeCompare(b.title),
        )
        .map((track) => ({ ...track, artworkUrl: artworkUrls.get(track.albumId) ?? null }));

    const albums = new Map<string, Album>();
    const artists = new Map<string, Artist>();
    for (const track of tracks) {
        let artist = artists.get(track.artistId);
        if (!artist) {
            artist = {
                id: track.artistId,
                sourceId: track.sourceId,
                name: track.albumArtist,
                albumCount: 0,
                trackCount: 0,
                artworkUrl: track.artworkUrl,
            };
            artists.set(artist.id, artist);
        }
        artist.trackCount += 1;

        const album = albums.get(track.albumId);
        if (album) {
            album.trackCount += 1;
            album.durationSeconds += track.durationSeconds;
            album.year ??= track.year;
        } else {
            artist.albumCount += 1;
            albums.set(track.albumId, {
                id: track.albumId,
                sourceId: track.sourceId,
                title: track.album,
                artist: track.albumArtist,
                artistId: track.artistId,
                year: track.year,
                genre: track.genre,
                trackCount: 1,
                durationSeconds: track.durationSeconds,
                artworkUrl: track.artworkUrl,
            });
        }
    }

    return {
        tracks,
        albums: [...albums.values()].sort((a, b) => a.title.localeCompare(b.title)),
        artists: [...artists.values()].sort((a, b) => a.name.localeCompare(b.name)),
    };
}
