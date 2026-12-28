import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export type ViewMode = 'list' | 'grid' | 'coverflow';

interface ViewModeContextValue {
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
}

const ViewModeContext = createContext<ViewModeContextValue | null>(null);

function getSectionKey(pathname: string): string {
    if (pathname === '/music/albums') {
        return 'albums';
    }
    if (pathname.startsWith('/music/artists')) {
        return 'artists';
    }
    if (pathname.startsWith('/music/genres')) {
        return 'genres';
    }
    if (pathname.startsWith('/playlists/')) {
        return 'playlists';
    }
    return 'songs';
}

function getDefaultMode(sectionKey: string): ViewMode {
    return sectionKey === 'albums' ? 'grid' : 'list';
}

export function ViewModeProvider({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const sectionKey = getSectionKey(pathname);
    const [modesBySection, setModesBySection] = useState<Record<string, ViewMode>>({});

    const viewMode = modesBySection[sectionKey] ?? getDefaultMode(sectionKey);

    const setViewMode = useCallback(
        (mode: ViewMode) => {
            setModesBySection((prev) => ({
                ...prev,
                [sectionKey]: mode,
            }));
        },
        [sectionKey],
    );

    const value = useMemo<ViewModeContextValue>(
        () => ({
            viewMode,
            setViewMode,
        }),
        [viewMode, setViewMode],
    );

    return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>;
}

export function useViewMode(): ViewModeContextValue {
    const ctx = useContext(ViewModeContext);
    if (!ctx) {
        throw new Error('useViewMode must be used within a ViewModeProvider');
    }
    return ctx;
}
