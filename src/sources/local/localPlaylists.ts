import type { StoredTrack } from './localStore';

export interface StoredPlaylist {
    id: string;
    name: string;
    trackIds: string[];
}

export interface PlaylistFile {
    /** From the playlist's own #PLAYLIST line, if it has one. */
    name: string | null;
    entries: string[];
}

/** .m3u8 is UTF-8 by definition, while old .m3u files are often in a Windows code page. */
export function decodePlaylist(bytes: ArrayBuffer): string {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder('windows-1252').decode(bytes);
    }
}

export function parseM3u(text: string): PlaylistFile {
    const lines = text
        .split(/\r\n|\r|\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    const title = lines.find((line) => line.startsWith('#PLAYLIST:'));
    return {
        name: title?.slice('#PLAYLIST:'.length).trim() || null,
        entries: lines.filter((line) => !line.startsWith('#')),
    };
}

/** Follows "." and ".." and drops empty parts. Null if the path climbs out of the folder. */
function normalize(parts: string[]): string | null {
    const result: string[] = [];
    for (const part of parts) {
        if (part === '..') {
            if (result.pop() === undefined) {
                return null;
            }
        } else if (part && part !== '.') {
            result.push(part);
        }
    }
    return result.join('/');
}

/** Ignores the differences between file systems: letter case and how accents are encoded. */
function fold(path: string): string {
    return path.normalize('NFC').toLowerCase();
}

/**
 * Makes a lookup from the entries of playlists to scanned tracks. Playlists made elsewhere often
 * hold paths that don't exist here, so those are matched by how they end.
 */
export function createEntryResolver(tracks: StoredTrack[]) {
    const byPath = new Map<string, string>();
    const byFoldedPath = new Map<string, string>();
    /* Every ending of every path, with null for one that several tracks share */
    const byEnding = new Map<string, string | null>();
    for (const track of tracks) {
        byPath.set(track.path, track.id);
        byFoldedPath.set(fold(track.path), track.id);
        const parts = fold(track.path).split('/');
        for (let i = 0; i < parts.length; i += 1) {
            const ending = parts.slice(i).join('/');
            byEnding.set(ending, byEnding.has(ending) ? null : track.id);
        }
    }

    /** `folder` is where the playlist is, relative to the scanned folder: "" or ending in "/". */
    return (entry: string, folder: string): string | null => {
        let path = entry;
        if (/^file:/i.test(path)) {
            try {
                path = decodeURIComponent(new URL(path).pathname);
            } catch {
                return null;
            }
        } else if (/^[a-z][a-z0-9+.-]+:\/\//i.test(path)) {
            return null; // A stream on the web
        }
        path = path.replace(/\\/g, '/');

        const absolute = /^([a-z]:)?\//i.test(path);
        const exact = absolute ? null : normalize(`${folder}${path}`.split('/'));
        if (exact !== null) {
            const id = byPath.get(exact) ?? byFoldedPath.get(fold(exact));
            if (id) {
                return id;
            }
        }

        // The longest ending that names one track; a bare file name only if it is the only one
        const parts = fold(path)
            .split('/')
            .filter((part) => part && part !== '.' && part !== '..' && !/^[a-z]:$/.test(part));
        for (let i = 0; i < parts.length; i += 1) {
            const id = byEnding.get(parts.slice(i).join('/'));
            if (id !== undefined) {
                return id;
            }
        }
        return null;
    };
}
