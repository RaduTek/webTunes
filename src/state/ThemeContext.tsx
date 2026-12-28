import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ThemeId } from '@/types/player';

interface ThemeContextValue {
    theme: ThemeId;
    setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_THEME_KEY = 'webtunes.theme.v1';

const THEME_TITLEBAR_COLORS: Record<ThemeId, string> = {
    'itunes-10': '#ececec',
};

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<ThemeId>(() => {
        try {
            const stored = localStorage.getItem(STORAGE_THEME_KEY);
            if (stored === 'itunes-10') {
                return stored;
            }
        } catch {
            // Use default theme.
        }
        return 'itunes-10';
    });

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (themeColorMeta) {
            themeColorMeta.content = THEME_TITLEBAR_COLORS[theme];
        }
        try {
            localStorage.setItem(STORAGE_THEME_KEY, theme);
        } catch {
            // Ignore storage errors.
        }
    }, [theme]);

    const value = useMemo(() => ({ theme, setTheme }), [theme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return ctx;
}
