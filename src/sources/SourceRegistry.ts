import type { MediaSourceProvider, SourceConnectionConfig } from '@/types/source';
import { DEMO_SOURCE_ID } from './demo/demoCatalog';
import { DemoProvider } from './demo/DemoProvider';
import { JellyfinProvider } from './jellyfin/JellyfinProvider';
import { LocalProvider } from './local/LocalProvider';

const STORAGE_SOURCES_KEY = 'webtunes.sources.v1';
const STORAGE_ACTIVE_SOURCE_KEY = 'webtunes.activeSourceId.v1';
const STORAGE_HIDE_DEMO_KEY = 'webtunes.hideDemo.v1';

export const DEFAULT_DEMO_CONFIG: SourceConnectionConfig = {
    id: DEMO_SOURCE_ID,
    type: 'demo',
    name: 'Demo Library',
};

export function createProviderFromConfig(config: SourceConnectionConfig): MediaSourceProvider {
    switch (config.type) {
        case 'jellyfin':
            return new JellyfinProvider(config);
        case 'local':
            return new LocalProvider(config);
        case 'demo':
        default:
            return new DemoProvider();
    }
}

export function loadStoredSources(): SourceConnectionConfig[] {
    try {
        const raw = localStorage.getItem(STORAGE_SOURCES_KEY);
        if (!raw) {
            return [DEFAULT_DEMO_CONFIG];
        }
        const parsed = JSON.parse(raw) as SourceConnectionConfig[];
        if (!Array.isArray(parsed) || parsed.length === 0) {
            return [DEFAULT_DEMO_CONFIG];
        }
        const hasDemo = parsed.some((item) => item.id === DEMO_SOURCE_ID);
        return hasDemo ? parsed : [DEFAULT_DEMO_CONFIG, ...parsed];
    } catch {
        return [DEFAULT_DEMO_CONFIG];
    }
}

export function saveStoredSources(sources: SourceConnectionConfig[]): void {
    try {
        localStorage.setItem(STORAGE_SOURCES_KEY, JSON.stringify(sources));
    } catch {
        // Ignore storage quota / privacy mode errors.
    }
}

export function loadActiveSourceId(sources: SourceConnectionConfig[]): string {
    try {
        const stored = localStorage.getItem(STORAGE_ACTIVE_SOURCE_KEY);
        if (stored && sources.some((source) => source.id === stored)) {
            return stored;
        }
    } catch {
        // Fallback to first source.
    }
    return sources[0]?.id ?? DEMO_SOURCE_ID;
}

export function saveActiveSourceId(sourceId: string): void {
    try {
        localStorage.setItem(STORAGE_ACTIVE_SOURCE_KEY, sourceId);
    } catch {
        // Ignore storage errors.
    }
}

export function loadHideDemo(): boolean {
    try {
        return localStorage.getItem(STORAGE_HIDE_DEMO_KEY) === 'true';
    } catch {
        return false;
    }
}

export function saveHideDemo(hidden: boolean): void {
    try {
        localStorage.setItem(STORAGE_HIDE_DEMO_KEY, String(hidden));
    } catch {
        // Ignore storage errors.
    }
}

export function generateDeviceId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `webtunes-${crypto.randomUUID()}`;
    }
    return `webtunes-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
