import {
    createEntryResolver,
    decodePlaylist,
    parseM3u,
    type StoredPlaylist,
} from './localPlaylists';
import type { StoredTrack } from './localStore';

const MIME_BY_EXTENSION: Record<string, string> = {
    mp3: 'audio/mpeg',
    m4a: 'audio/mp4',
    m4b: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg; codecs=opus',
    wav: 'audio/wav',
    weba: 'audio/webm',
};
/* Music that no browser plays, counted so that its absence is explained. */
const UNPLAYABLE_EXTENSIONS = new Set(['aif', 'aiff', 'ape', 'wma', 'wv']);
const PLAYLIST_EXTENSIONS = new Set(['m3u', 'm3u8']);
const PARALLEL_FILES = 4;

export interface ScanResult {
    tracks: StoredTrack[];
    covers: Map<string, Blob>;
    playlists: StoredPlaylist[];
    /** Audio files left out, as they can't be read or played. */
    skipped: number;
}

export interface ScanOptions {
    sourceId: string;
    onProgress?: (done: number, total: number) => void;
    canPlay?: (mimeType: string) => boolean;
}

interface FoundFile {
    path: string;
    handle: FileSystemFileHandle;
}

function canBrowserPlay(mimeType: string): boolean {
    return new Audio().canPlayType(mimeType) !== '';
}

function extensionOf(name: string): string {
    return name.slice(name.lastIndexOf('.') + 1).toLowerCase();
}

/** A short stable ID that is safe to put in a URL. */
export function hashId(prefix: string, value: string): string {
    let a = 0x811c9dc5;
    let b = 0x01000193;
    for (let i = 0; i < value.length; i += 1) {
        const code = value.charCodeAt(i);
        a = Math.imul(a ^ code, 0x01000193);
        b = Math.imul(b ^ code, 0x85ebca6b);
    }
    return `${prefix}-${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}`;
}

async function findFiles(
    directory: FileSystemDirectoryHandle,
    prefix = '',
    found: FoundFile[] = [],
): Promise<FoundFile[]> {
    for await (const entry of directory.values()) {
        // Hidden files include the "._" companions that macOS leaves beside music
        if (entry.name.startsWith('.')) {
            continue;
        }
        if (entry.kind === 'directory') {
            await findFiles(entry, `${prefix}${entry.name}/`, found);
        } else {
            found.push({ path: `${prefix}${entry.name}`, handle: entry });
        }
    }
    return found;
}

async function readTrack(found: FoundFile, sourceId: string) {
    const { parseBlob } = await import('music-metadata');
    const file = await found.handle.getFile();
    let metadata = await parseBlob(file);
    if (!metadata.format.duration) {
        // Some files only reveal their length when read to the end
        metadata = await parseBlob(file, { duration: true });
    }
    const { common, format } = metadata;
    if (format.codec === 'ALAC') {
        return null;
    }

    const artist = common.artist?.trim() || 'Unknown Artist';
    const albumArtist =
        common.albumArtist?.trim() || (common.compilation ? 'Various Artists' : artist);
    const album = common.album?.trim() || 'Unknown Album';
    const track: StoredTrack = {
        id: hashId('track', found.path),
        sourceId,
        path: found.path,
        title: common.title?.trim() || found.handle.name.replace(/\.[^.]+$/, ''),
        artist,
        // Grouped by album artist, so that guests don't split an album
        artistId: hashId('artist', albumArtist.toLowerCase()),
        album,
        albumId: hashId('album', `${albumArtist}\n${album}`.toLowerCase()),
        albumArtist,
        trackNumber: common.trackNumber ?? 0,
        discNumber: common.discNumber ?? 1,
        durationSeconds: format.duration ?? 0,
        year: common.year ?? null,
        genre: common.genres?.[0]?.trim() || 'Unknown',
        playCount: 0,
        bitrateKbps: format.bitrate ? Math.round(format.bitrate / 1000) : null,
        fileSizeBytes: file.size,
    };
    const picture = common.picture?.[0];
    const cover = picture
        ? new Blob([new Uint8Array(picture.data)], { type: picture.format })
        : null;
    return { track, cover };
}

async function readPlaylists(files: FoundFile[], tracks: StoredTrack[]) {
    const resolve = createEntryResolver(tracks);
    const playlists: StoredPlaylist[] = [];
    for (const { path, handle } of files) {
        try {
            const bytes = await (await handle.getFile()).arrayBuffer();
            const { name, entries } = parseM3u(decodePlaylist(bytes));
            const folder = path.slice(0, path.lastIndexOf('/') + 1);
            const ids = entries.map((entry) => resolve(entry, folder));
            // Once each, as lists tell their rows apart by track
            const trackIds = [...new Set(ids.filter((id) => id !== null))];
            if (trackIds.length > 0) {
                playlists.push({
                    id: hashId('playlist', path),
                    name: name ?? handle.name.replace(/\.[^.]+$/, ''),
                    trackIds,
                });
            }
        } catch {
            // An unreadable playlist is left out
        }
    }
    return playlists.sort((a, b) => a.name.localeCompare(b.name));
}

/** Reads the tags of every audio file in a folder and its subfolders, and the playlists. */
export async function scanFolder(
    directory: FileSystemDirectoryHandle,
    { sourceId, onProgress, canPlay = canBrowserPlay }: ScanOptions,
): Promise<ScanResult> {
    const result: ScanResult = { tracks: [], covers: new Map(), playlists: [], skipped: 0 };
    const files: FoundFile[] = [];
    const playlistFiles: FoundFile[] = [];
    for (const found of await findFiles(directory)) {
        const extension = extensionOf(found.path);
        const mimeType = MIME_BY_EXTENSION[extension];
        if (PLAYLIST_EXTENSIONS.has(extension)) {
            playlistFiles.push(found);
        } else if (mimeType && canPlay(mimeType)) {
            files.push(found);
        } else if (mimeType || UNPLAYABLE_EXTENSIONS.has(extension)) {
            result.skipped += 1;
        }
    }

    let next = 0;
    let done = 0;
    onProgress?.(0, files.length);
    const worker = async () => {
        while (next < files.length) {
            const found = files[next++];
            try {
                const read = await readTrack(found, sourceId);
                if (read) {
                    result.tracks.push(read.track);
                    if (read.cover && !result.covers.has(read.track.albumId)) {
                        result.covers.set(read.track.albumId, read.cover);
                    }
                } else {
                    result.skipped += 1;
                }
            } catch {
                // One damaged file shouldn't end the scan
                result.skipped += 1;
            }
            onProgress?.(++done, files.length);
        }
    };
    await Promise.all(Array.from({ length: PARALLEL_FILES }, worker));
    result.playlists = await readPlaylists(playlistFiles, result.tracks);
    return result;
}
