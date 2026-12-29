import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import type { LibrarySummary, Playlist } from '@/types/media';
import type {
    JellyfinCredentials,
    MediaSourceProvider,
    SourceConnectionConfig,
} from '@/types/source';
import {
    createProviderFromConfig,
    generateDeviceId,
    loadActiveSourceId,
    loadHideDemo,
    loadStoredSources,
    saveActiveSourceId,
    saveHideDemo,
    saveStoredSources,
} from '@/sources/SourceRegistry';
import { DEMO_SOURCE_ID } from '@/sources/demo/demoCatalog';
import { ensureReadAccess } from '@/sources/local/LocalProvider';
import { scanFolder } from '@/sources/local/localScanner';
import { deleteLibrary, loadLibrary, saveLibrary } from '@/sources/local/localStore';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { JellyfinClient, normalizeServerUrl } from '@/sources/jellyfin/JellyfinClient';
import {
    getSourceUnavailableReason as resolveSourceUnavailableReason,
    isOnlineSource,
    probeOnlineSource,
} from '@/sources/sourceAvailability';

export interface ScanProgress {
    name: string;
    done: number;
    total: number;
}

/** Scans a folder into the browser's storage, giving what the source's settings record. */
async function scanIntoStore(
    sourceId: string,
    handle: FileSystemDirectoryHandle,
    onProgress: (done: number, total: number) => void,
) {
    const { tracks, covers, playlists, skipped } = await scanFolder(handle, {
        sourceId,
        onProgress,
    });
    if (tracks.length === 0) {
        throw new Error(`No playable music found in "${handle.name}".`);
    }
    await saveLibrary({ sourceId, handle, tracks, covers, playlists });
    return { trackCount: tracks.length, skippedCount: skipped, scannedAt: Date.now() };
}

interface SourceContextValue {
    /** The sources on show, which leaves out a hidden demo library. */
    sources: SourceConnectionConfig[];
    demoHidden: boolean;
    /** False while the demo is the only source. */
    canHideDemo: boolean;
    setHideDemo: (hidden: boolean) => void;
    activeSourceId: string;
    activeSourceConfig: SourceConnectionConfig;
    provider: MediaSourceProvider;
    /** The provider of any connected source, or null if it has been disconnected. */
    getProvider: (sourceId: string) => MediaSourceProvider | null;
    playlists: Playlist[];
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    statusSummary: LibrarySummary;
    setStatusSummary: (summary: LibrarySummary) => void;
    selectSource: (sourceId: string) => void;
    connectJellyfin: (credentials: JellyfinCredentials) => Promise<SourceConnectionConfig>;
    /** The folder scan under way, if any. */
    scan: ScanProgress | null;
    /** Null if the folder picker was dismissed. Must be called from a click. */
    addLocalFolder: () => Promise<SourceConnectionConfig | null>;
    /** Must be called from a click. */
    rescanSource: (sourceId: string) => Promise<void>;
    renameSource: (sourceId: string, name: string) => void;
    removeSource: (sourceId: string) => void;
    refreshPlaylists: () => Promise<void>;
    /** False when the browser reports no network connectivity. */
    isOnline: boolean;
    /** Returns a short reason if a source cannot be reached right now, or null if available. */
    getSourceUnavailableReason: (sourceId: string) => string | null;
    isSourceAvailable: (sourceId: string) => boolean;
    /** Re-probes an online source to check if it is reachable again. */
    recheckSource: (sourceId: string) => Promise<boolean>;
}

const SourceContext = createContext<SourceContextValue | null>(null);

const EMPTY_SUMMARY: LibrarySummary = {
    trackCount: 0,
    totalDurationSeconds: 0,
    totalSizeBytes: 0,
};

export function SourceProvider({ children }: { children: ReactNode }) {
    const [allSources, setSources] = useState<SourceConnectionConfig[]>(() => loadStoredSources());
    const [chosenSourceId, setActiveSourceId] = useState<string>(() =>
        loadActiveSourceId(loadStoredSources()),
    );
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusSummary, setStatusSummary] = useState<LibrarySummary>(EMPTY_SUMMARY);
    const isOnline = useOnlineStatus();
    const [reachability, setReachability] = useState<Record<string, boolean>>({});

    const [hideDemo, setHideDemoState] = useState(loadHideDemo);
    // The demo comes back when it is all there is, so that there is always a library
    const canHideDemo = allSources.some((s) => s.id !== DEMO_SOURCE_ID);
    const demoHidden = hideDemo && canHideDemo;
    const sources = useMemo(
        () => (demoHidden ? allSources.filter((s) => s.id !== DEMO_SOURCE_ID) : allSources),
        [allSources, demoHidden],
    );

    const activeSourceConfig = useMemo(() => {
        return sources.find((s) => s.id === chosenSourceId) ?? sources[0];
    }, [sources, chosenSourceId]);
    const activeSourceId = activeSourceConfig.id;

    // Providers are kept, as some are costly to fill. A rename leaves them as they are.
    const providersRef = useRef(
        new Map<string, { version: string; provider: MediaSourceProvider }>(),
    );
    const providerFor = useCallback((config: SourceConnectionConfig) => {
        const version = JSON.stringify({ ...config, name: '' });
        let cached = providersRef.current.get(config.id);
        if (cached?.version !== version) {
            cached = { version, provider: createProviderFromConfig(config) };
            providersRef.current.set(config.id, cached);
        }
        return cached.provider;
    }, []);
    const provider = providerFor(activeSourceConfig);
    const getProvider = useCallback(
        (sourceId: string) => {
            // Songs queued from the demo still play after it is hidden
            const config = allSources.find((s) => s.id === sourceId);
            return config ? providerFor(config) : null;
        },
        [allSources, providerFor],
    );

    const onlineSources = useMemo(() => allSources.filter(isOnlineSource), [allSources]);

    useEffect(() => {
        if (!isOnline || onlineSources.length === 0) {
            return;
        }
        const controller = new AbortController();
        void Promise.all(
            onlineSources.map(async (source) => {
                const reachable = await probeOnlineSource(source, controller.signal);
                return [source.id, reachable] as const;
            }),
        ).then((results) => {
            if (controller.signal.aborted) {
                return;
            }
            setReachability((prev) => {
                const next = { ...prev };
                for (const [id, reachable] of results) {
                    next[id] = reachable;
                }
                return next;
            });
        });

        return () => {
            controller.abort();
        };
    }, [isOnline, onlineSources]);

    const getSourceUnavailableReason = useCallback(
        (sourceId: string) => {
            const config = allSources.find((s) => s.id === sourceId);
            if (!config) {
                return null;
            }
            return resolveSourceUnavailableReason(config, isOnline, reachability);
        },
        [allSources, isOnline, reachability],
    );

    const isSourceAvailable = useCallback(
        (sourceId: string) => getSourceUnavailableReason(sourceId) === null,
        [getSourceUnavailableReason],
    );

    const recheckSource = useCallback(
        async (sourceId: string) => {
            const config = allSources.find((s) => s.id === sourceId);
            if (!config || !isOnlineSource(config)) {
                return true;
            }
            if (!isOnline) {
                return false;
            }
            const reachable = await probeOnlineSource(config);
            setReachability((prev) => ({ ...prev, [sourceId]: reachable }));
            return reachable;
        },
        [allSources, isOnline],
    );

    const activeSourceUnavailable = getSourceUnavailableReason(activeSourceId) !== null;

    const refreshPlaylists = useCallback(async () => {
        if (activeSourceUnavailable) {
            setPlaylists([]);
            return;
        }
        try {
            const loaded = await provider.getPlaylists();
            setPlaylists(loaded);
        } catch (err: unknown) {
            setPlaylists([]);
            if (isOnline && isOnlineSource(activeSourceConfig) && err instanceof TypeError) {
                setReachability((prev) => ({ ...prev, [activeSourceConfig.id]: false }));
            }
        }
    }, [provider, activeSourceUnavailable, isOnline, activeSourceConfig]);

    useEffect(() => {
        void refreshPlaylists();
    }, [refreshPlaylists]);

    const selectSource = useCallback((sourceId: string) => {
        setActiveSourceId(sourceId);
        saveActiveSourceId(sourceId);
        setSearchQuery('');
    }, []);

    const setHideDemo = useCallback(
        (hidden: boolean) => {
            setHideDemoState(hidden);
            saveHideDemo(hidden);
            // Leaving the demo for another library, as a search of it wouldn't apply there
            if (hidden && activeSourceId === DEMO_SOURCE_ID) {
                const next = allSources.find((s) => s.id !== DEMO_SOURCE_ID);
                if (next) {
                    selectSource(next.id);
                }
            }
        },
        [activeSourceId, allSources, selectSource],
    );

    const connectJellyfin = useCallback(async (credentials: JellyfinCredentials) => {
        const normalizedUrl = normalizeServerUrl(credentials.serverUrl);
        if (!normalizedUrl) {
            throw new Error('Please enter a Jellyfin server URL.');
        }

        const deviceId = generateDeviceId();
        const client = new JellyfinClient({
            serverUrl: normalizedUrl,
            deviceId,
        });

        const [authResponse, publicInfo] = await Promise.all([
            client.authenticateByName(credentials.username.trim(), credentials.password),
            client.getPublicSystemInfo().catch(() => null),
        ]);

        const fallbackName =
            publicInfo?.ServerName || new URL(normalizedUrl).hostname || 'Jellyfin Server';

        const newConfig: SourceConnectionConfig = {
            id: `jellyfin-${Date.now()}`,
            type: 'jellyfin',
            name: credentials.displayName?.trim() || fallbackName,
            serverUrl: normalizedUrl,
            userId: authResponse.User.Id,
            username: authResponse.User.Name,
            accessToken: authResponse.AccessToken,
            deviceId,
        };

        setSources((prev) => {
            const updated = [...prev, newConfig];
            saveStoredSources(updated);
            return updated;
        });
        setReachability((prev) => ({ ...prev, [newConfig.id]: true }));
        setActiveSourceId(newConfig.id);
        saveActiveSourceId(newConfig.id);
        setSearchQuery('');

        return newConfig;
    }, []);

    const [scan, setScan] = useState<ScanProgress | null>(null);

    const addLocalFolder = useCallback(async () => {
        let handle: FileSystemDirectoryHandle;
        try {
            handle = await window.showDirectoryPicker!({ id: 'webtunes-music', mode: 'read' });
        } catch (err: unknown) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                return null;
            }
            throw err;
        }

        const id = `local-${Date.now()}`;
        const name = handle.name || 'Local Music';
        setScan({ name, done: 0, total: 0 });
        try {
            const summary = await scanIntoStore(id, handle, (done, total) =>
                setScan({ name, done, total }),
            );
            const newConfig: SourceConnectionConfig = { id, type: 'local', name, ...summary };
            setSources((prev) => {
                const updated = [...prev, newConfig];
                saveStoredSources(updated);
                return updated;
            });
            setActiveSourceId(id);
            saveActiveSourceId(id);
            setSearchQuery('');
            return newConfig;
        } finally {
            setScan(null);
        }
    }, []);

    const rescanSource = useCallback(async (sourceId: string) => {
        const library = await loadLibrary(sourceId);
        if (!library) {
            throw new Error('This folder is no longer stored in the browser. Add it again.');
        }
        await ensureReadAccess(library.handle);
        const name = library.handle.name;
        setScan({ name, done: 0, total: 0 });
        try {
            const summary = await scanIntoStore(sourceId, library.handle, (done, total) =>
                setScan({ name, done, total }),
            );
            // New settings make a new provider, which reads the new index
            setSources((prev) => {
                const updated = prev.map((item) =>
                    item.id === sourceId ? { ...item, ...summary } : item,
                );
                saveStoredSources(updated);
                return updated;
            });
        } finally {
            setScan(null);
        }
    }, []);

    const renameSource = useCallback((sourceId: string, name: string) => {
        setSources((prev) => {
            const updated = prev.map((item) => (item.id === sourceId ? { ...item, name } : item));
            saveStoredSources(updated);
            return updated;
        });
    }, []);

    const removeSource = useCallback(
        (sourceId: string) => {
            if (sourceId === DEMO_SOURCE_ID) {
                return;
            }
            if (sourceId.startsWith('local-')) {
                void deleteLibrary(sourceId).catch(() => undefined);
            }
            setSources((prev) => {
                const updated = prev.filter((item) => item.id !== sourceId);
                saveStoredSources(updated);
                if (activeSourceId === sourceId) {
                    const fallbackId = updated[0]?.id ?? DEMO_SOURCE_ID;
                    setActiveSourceId(fallbackId);
                    saveActiveSourceId(fallbackId);
                }
                return updated;
            });
        },
        [activeSourceId],
    );

    const value = useMemo<SourceContextValue>(
        () => ({
            sources,
            demoHidden,
            canHideDemo,
            setHideDemo,
            activeSourceId,
            activeSourceConfig,
            provider,
            getProvider,
            playlists,
            searchQuery,
            setSearchQuery,
            statusSummary,
            setStatusSummary,
            selectSource,
            connectJellyfin,
            scan,
            addLocalFolder,
            rescanSource,
            renameSource,
            removeSource,
            refreshPlaylists,
            isOnline,
            getSourceUnavailableReason,
            isSourceAvailable,
            recheckSource,
        }),
        [
            sources,
            demoHidden,
            canHideDemo,
            setHideDemo,
            activeSourceId,
            activeSourceConfig,
            provider,
            getProvider,
            playlists,
            searchQuery,
            statusSummary,
            selectSource,
            connectJellyfin,
            scan,
            addLocalFolder,
            rescanSource,
            renameSource,
            removeSource,
            refreshPlaylists,
            isOnline,
            getSourceUnavailableReason,
            isSourceAvailable,
            recheckSource,
        ],
    );

    return <SourceContext.Provider value={value}>{children}</SourceContext.Provider>;
}

export function useSource(): SourceContextValue {
    const ctx = useContext(SourceContext);
    if (!ctx) {
        throw new Error('useSource must be used within a SourceProvider');
    }
    return ctx;
}
