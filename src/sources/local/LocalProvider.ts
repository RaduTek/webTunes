import { CatalogProvider, type Catalog } from '@/sources/CatalogProvider';
import type { Playlist, Track } from '@/types/media';
import type { SourceConnectionConfig, StreamSource, TrackDetails } from '@/types/source';
import { buildCatalog } from './localCatalog';
import { loadLibrary, type LocalLibrary } from './localStore';

interface LoadedLibrary {
    library: LocalLibrary;
    catalog: Catalog;
    paths: Map<string, string>;
}

/** Asks for access to a folder again if needed, which only works right after a click or key. */
export async function ensureReadAccess(handle: FileSystemDirectoryHandle): Promise<void> {
    const descriptor = { mode: 'read' } as const;
    if ((await handle.queryPermission(descriptor)) === 'granted') {
        return;
    }
    const state = await handle.requestPermission(descriptor).catch(() => 'denied' as const);
    if (state !== 'granted') {
        throw new Error(`Press play again and allow access to "${handle.name}".`);
    }
}

export class LocalProvider extends CatalogProvider {
    readonly id: string;
    readonly type = 'local' as const;
    readonly name: string;

    private loading: Promise<LoadedLibrary> | null = null;

    constructor(config: SourceConnectionConfig) {
        super();
        this.id = config.id;
        this.name = config.name;
    }

    private load(): Promise<LoadedLibrary> {
        this.loading ??= this.read().catch((err: unknown) => {
            this.loading = null;
            throw err;
        });
        return this.loading;
    }

    private async read(): Promise<LoadedLibrary> {
        const library = await loadLibrary(this.id);
        if (!library) {
            throw new Error('This folder is no longer stored in the browser. Add it again.');
        }
        const artworkUrls = new Map(
            [...library.covers].map(([albumId, cover]) => [albumId, URL.createObjectURL(cover)]),
        );
        return {
            library,
            catalog: buildCatalog(library.tracks, artworkUrls),
            paths: new Map(library.tracks.map((track) => [track.id, track.path])),
        };
    }

    protected async loadCatalog(): Promise<Catalog> {
        return (await this.load()).catalog;
    }

    async getPlaylists(): Promise<Playlist[]> {
        const { library } = await this.load();
        const durations = new Map(library.tracks.map((track) => [track.id, track.durationSeconds]));
        return (library.playlists ?? []).map(({ id, name, trackIds }) => ({
            id,
            sourceId: this.id,
            name,
            trackCount: trackIds.length,
            durationSeconds: trackIds.reduce((sum, track) => sum + (durations.get(track) ?? 0), 0),
            description: '',
        }));
    }

    async getPlaylistTracks(playlistId: string): Promise<Track[]> {
        const { library, catalog } = await this.load();
        const playlist = library.playlists?.find((item) => item.id === playlistId);
        const tracks = new Map(catalog.tracks.map((track) => [track.id, track]));
        return (playlist?.trackIds ?? []).flatMap((id) => tracks.get(id) ?? []);
    }

    /** Reads a track's file from the folder, asking for access again if needed. */
    private async openFile(track: Track): Promise<{ file: File; location: string }> {
        const { library, paths } = await this.load();
        const path = paths.get(track.id);
        await ensureReadAccess(library.handle);
        try {
            if (!path) {
                throw new Error();
            }
            const folders = path.split('/');
            const fileName = folders.pop()!;
            let directory = library.handle;
            for (const folder of folders) {
                directory = await directory.getDirectoryHandle(folder);
            }
            const file = await (await directory.getFileHandle(fileName)).getFile();
            return { file, location: `${library.handle.name}/${path}` };
        } catch {
            throw new Error(`"${track.title}" is no longer in the folder. Rescan it.`);
        }
    }

    async resolveStreamUrl(track: Track): Promise<StreamSource> {
        const { file } = await this.openFile(track);
        const url = URL.createObjectURL(file);
        return { url, release: () => URL.revokeObjectURL(url) };
    }

    async getTrackDetails(track: Track): Promise<TrackDetails> {
        const { file, location } = await this.openFile(track);
        const { parseBlob } = await import('music-metadata');
        const { common, format } = await parseBlob(file, { skipCovers: true });
        const lyrics = (common.lyrics ?? [])
            .map((tag) => tag.text || tag.syncText.map((line) => line.text).join('\n'))
            .find((text) => text.trim());
        return {
            location,
            lyrics: lyrics?.trim() ?? null,
            container: format.container ?? null,
            codec: format.codec ?? null,
            // Some files only give it away when read to the end, as the scan did
            bitrateKbps: format.bitrate ? Math.round(format.bitrate / 1000) : track.bitrateKbps,
            sampleRateHz: format.sampleRate ?? null,
            bitsPerSample: format.bitsPerSample ?? null,
            channels: format.numberOfChannels ?? null,
            fileSizeBytes: file.size,
        };
    }
}
