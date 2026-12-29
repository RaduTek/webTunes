import type { MusicSyncSettings, SyncListKind, SyncSettings } from '@/types/device';

function emptySelection(): MusicSyncSettings['selection'] {
    return { playlists: new Set(), artists: new Set(), albums: new Set(), genres: new Set() };
}

export function createSyncSettings(sourceId: string): SyncSettings {
    return {
        options: { onlyChecked: false, convertBitrate: false, manuallyManage: false },
        music: {
            enabled: false,
            sourceId,
            scope: 'library',
            selection: emptySelection(),
        },
    };
}

/** Syncs with another source. What was picked belonged to the old one, so it is cleared. */
export function changeSyncSource(settings: SyncSettings, sourceId: string): SyncSettings {
    if (settings.music.sourceId === sourceId) {
        return settings;
    }
    return { ...settings, music: { ...settings.music, sourceId, selection: emptySelection() } };
}

/** Falls back to the first source once the chosen one is disconnected. */
export function resolveSyncSource(settings: SyncSettings, sourceIds: string[]): SyncSettings {
    if (sourceIds.length === 0 || sourceIds.includes(settings.music.sourceId)) {
        return settings;
    }
    return changeSyncSource(settings, sourceIds[0]);
}

export function toggleSyncItem(
    settings: SyncSettings,
    kind: SyncListKind,
    id: string,
): SyncSettings {
    const items = new Set(settings.music.selection[kind]);
    if (!items.delete(id)) {
        items.add(id);
    }
    const selection = { ...settings.music.selection, [kind]: items };
    return { ...settings, music: { ...settings.music, selection } };
}
