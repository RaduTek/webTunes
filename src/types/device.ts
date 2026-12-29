export type DeviceMediaType = 'audio' | 'video' | 'photos' | 'other';

export interface Device {
    id: string;
    name: string;
    model: string;
    /** URL of its picture, which is square. */
    pictureUrl: string;
    capacityBytes: number;
    usedBytes: Record<DeviceMediaType, number>;
    softwareVersion: string;
    serialNumber: string;
}

export interface SyncOptions {
    onlyChecked: boolean;
    convertBitrate: boolean;
    manuallyManage: boolean;
}

/** The kinds of things that can be picked to sync, rather than the entire library. */
export type SyncListKind = 'playlists' | 'artists' | 'albums' | 'genres';

export interface MusicSyncSettings {
    enabled: boolean;
    /** The media source that the device takes its music from. */
    sourceId: string;
    scope: 'library' | 'selected';
    /** Ids within the source; genres go by name. */
    selection: Record<SyncListKind, ReadonlySet<string>>;
}

export interface SyncSettings {
    options: SyncOptions;
    music: MusicSyncSettings;
}
