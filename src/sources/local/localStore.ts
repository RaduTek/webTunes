import type { Track } from '@/types/media';
import type { StoredPlaylist } from './localPlaylists';

/** A scanned track. Its artwork URL is made afresh on every visit, from the album's cover. */
export type StoredTrack = Omit<Track, 'artworkUrl'> & {
    /** Where the file is, relative to the chosen folder. */
    path: string;
};

export interface LocalLibrary {
    sourceId: string;
    handle: FileSystemDirectoryHandle;
    tracks: StoredTrack[];
    covers: Map<string, Blob>;
    /** Missing from folders scanned before playlists were read. */
    playlists?: StoredPlaylist[];
}

const DB_NAME = 'webtunes.local';
const STORE = 'libraries';

function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            request.result.createObjectStore(STORE, { keyPath: 'sourceId' });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function run<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
    const db = await openDatabase();
    try {
        return await new Promise<T>((resolve, reject) => {
            const transaction = db.transaction(STORE, mode);
            const request = operation(transaction.objectStore(STORE));
            transaction.oncomplete = () => resolve(request.result);
            transaction.onabort = () => reject(transaction.error);
        });
    } finally {
        db.close();
    }
}

export async function saveLibrary(library: LocalLibrary): Promise<void> {
    await run('readwrite', (store) => store.put(library));
}

export function loadLibrary(sourceId: string): Promise<LocalLibrary | undefined> {
    return run('readonly', (store) => store.get(sourceId));
}

export async function deleteLibrary(sourceId: string): Promise<void> {
    await run('readwrite', (store) => store.delete(sourceId));
}
