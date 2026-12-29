import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEMO_DEVICE } from '@/devices/demoDevice';
import { createSyncSettings, resolveSyncSource } from '@/devices/syncSettings';
import type { Device, SyncSettings } from '@/types/device';
import { useSource } from './SourceContext';

interface DeviceContextValue {
    device: Device;
    /** Kept in memory only, until there are real devices to keep them for. */
    syncSettings: SyncSettings;
    updateSyncSettings: (update: (settings: SyncSettings) => SyncSettings) => void;
}

const DeviceContext = createContext<DeviceContextValue | null>(null);

export function DeviceProvider({ children }: { children: ReactNode }) {
    const { sources, activeSourceId } = useSource();
    const [stored, setStored] = useState(() => createSyncSettings(activeSourceId));

    const sourceIds = useMemo(() => sources.map((source) => source.id), [sources]);
    const syncSettings = useMemo(() => resolveSyncSource(stored, sourceIds), [stored, sourceIds]);
    const updateSyncSettings = useCallback(
        (update: (settings: SyncSettings) => SyncSettings) =>
            setStored((prev) => update(resolveSyncSource(prev, sourceIds))),
        [sourceIds],
    );

    const value = useMemo(
        () => ({ device: DEMO_DEVICE, syncSettings, updateSyncSettings }),
        [syncSettings, updateSyncSettings],
    );
    return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceContextValue {
    const context = useContext(DeviceContext);
    if (!context) {
        throw new Error('useDevice must be used within a DeviceProvider');
    }
    return context;
}
