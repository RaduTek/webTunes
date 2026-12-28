import { CatalogProvider, type Catalog } from '@/sources/CatalogProvider';
import type { Playlist, Track } from '@/types/media';
import type { StreamSource, TrackDetails } from '@/types/source';
import { DEMO_SAMPLE_RATE, getDemoTrackAudioUrl } from './demoAudio';
import {
    DEMO_ALBUMS,
    DEMO_ARTISTS,
    DEMO_PLAYLISTS,
    DEMO_PLAYLIST_TRACK_MAP,
    DEMO_SOURCE_ID,
    DEMO_TRACKS,
} from './demoCatalog';

export class DemoProvider extends CatalogProvider {
    readonly id = DEMO_SOURCE_ID;
    readonly type = 'demo' as const;
    readonly name = 'Demo Library';

    protected async loadCatalog(): Promise<Catalog> {
        return { tracks: DEMO_TRACKS, albums: DEMO_ALBUMS, artists: DEMO_ARTISTS };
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

    async resolveStreamUrl(track: Track): Promise<StreamSource> {
        // Cached for the life of the page, so there is nothing to release
        return { url: getDemoTrackAudioUrl(track.id, track.durationSeconds) };
    }

    /** Describes the WAV that is generated for playback: 16-bit mono. */
    async getTrackDetails(track: Track): Promise<TrackDetails> {
        return {
            location: null,
            lyrics: null,
            container: 'WAVE',
            codec: 'PCM',
            bitrateKbps: Math.round((DEMO_SAMPLE_RATE * 16) / 1000),
            sampleRateHz: DEMO_SAMPLE_RATE,
            bitsPerSample: 16,
            channels: 1,
            fileSizeBytes: 44 + Math.floor(DEMO_SAMPLE_RATE * track.durationSeconds) * 2,
        };
    }
}
