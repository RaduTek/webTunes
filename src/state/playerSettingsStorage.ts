import type { PlayerState } from '@/types/player';

export type PlayerSettings = Pick<PlayerState, 'volume' | 'isMuted' | 'shuffle' | 'repeat'>;

export const STORAGE_PLAYER_SETTINGS_KEY = 'webtunes.player.v1';

/** Returns only the stored values that are valid; anything else keeps its default. */
export function loadPlayerSettings(): Partial<PlayerSettings> {
    const settings: Partial<PlayerSettings> = {};
    try {
        const stored: unknown = JSON.parse(
            localStorage.getItem(STORAGE_PLAYER_SETTINGS_KEY) ?? 'null',
        );
        if (typeof stored !== 'object' || stored === null) {
            return settings;
        }
        const { volume, isMuted, shuffle, repeat } = stored as Record<string, unknown>;
        if (typeof volume === 'number' && volume >= 0 && volume <= 1) {
            settings.volume = volume;
        }
        if (typeof isMuted === 'boolean') {
            settings.isMuted = isMuted;
        }
        if (typeof shuffle === 'boolean') {
            settings.shuffle = shuffle;
        }
        if (repeat === 'off' || repeat === 'all' || repeat === 'one') {
            settings.repeat = repeat;
        }
    } catch {
        // Use default settings.
    }
    return settings;
}

export function savePlayerSettings(settings: PlayerSettings): void {
    try {
        localStorage.setItem(STORAGE_PLAYER_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Ignore storage errors.
    }
}
