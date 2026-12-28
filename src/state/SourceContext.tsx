import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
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
    loadStoredSources,
    saveActiveSourceId,
    saveStoredSources,
} from '@/sources/SourceRegistry';
import { DEMO_SOURCE_ID } from '@/sources/demo/demoCatalog';
import { JellyfinClient, normalizeServerUrl } from '@/sources/jellyfin/JellyfinClient';

interface SourceContextValue {
    sources: SourceConnectionConfig[];
    activeSourceId: string;
    activeSourceConfig: SourceConnectionConfig;
    provider: MediaSourceProvider;
    playlists: Playlist[];
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    statusSummary: LibrarySummary;
    setStatusSummary: (summary: LibrarySummary) => void;
    selectSource: (sourceId: string) => void;
    connectJellyfin: (credentials: JellyfinCredentials) => Promise<SourceConnectionConfig>;
    removeSource: (sourceId: string) => void;
    refreshPlaylists: () => Promise<void>;
}

const SourceContext = createContext<SourceContextValue | null>(null);

const EMPTY_SUMMARY: LibrarySummary = {
    trackCount: 0,
    totalDurationSeconds: 0,
    totalSizeBytes: 0,
};

export function SourceProvider({ children }: { children: ReactNode }) {
    const [sources, setSources] = useState<SourceConnectionConfig[]>(() => loadStoredSources());
    const [activeSourceId, setActiveSourceId] = useState<string>(() =>
        loadActiveSourceId(loadStoredSources()),
    );
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusSummary, setStatusSummary] = useState<LibrarySummary>(EMPTY_SUMMARY);

    const activeSourceConfig = useMemo(() => {
        return sources.find((s) => s.id === activeSourceId) ?? sources[0];
    }, [sources, activeSourceId]);

    const provider = useMemo(
        () => createProviderFromConfig(activeSourceConfig),
        [activeSourceConfig],
    );

    const refreshPlaylists = useCallback(async () => {
        try {
            const loaded = await provider.getPlaylists();
            setPlaylists(loaded);
        } catch {
            setPlaylists([]);
        }
    }, [provider]);

    useEffect(() => {
        void refreshPlaylists();
    }, [refreshPlaylists]);

    const selectSource = useCallback((sourceId: string) => {
        setActiveSourceId(sourceId);
        saveActiveSourceId(sourceId);
        setSearchQuery('');
    }, []);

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
        setActiveSourceId(newConfig.id);
        saveActiveSourceId(newConfig.id);
        setSearchQuery('');

        return newConfig;
    }, []);

    const removeSource = useCallback(
        (sourceId: string) => {
            if (sourceId === DEMO_SOURCE_ID) {
                return;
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
            activeSourceId,
            activeSourceConfig,
            provider,
            playlists,
            searchQuery,
            setSearchQuery,
            statusSummary,
            setStatusSummary,
            selectSource,
            connectJellyfin,
            removeSource,
            refreshPlaylists,
        }),
        [
            sources,
            activeSourceId,
            activeSourceConfig,
            provider,
            playlists,
            searchQuery,
            statusSummary,
            selectSource,
            connectJellyfin,
            removeSource,
            refreshPlaylists,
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
