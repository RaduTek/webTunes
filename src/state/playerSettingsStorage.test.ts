// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
    STORAGE_PLAYER_SETTINGS_KEY,
    loadPlayerSettings,
    savePlayerSettings,
} from './playerSettingsStorage';

describe('playerSettingsStorage', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('round-trips saved settings', () => {
        const settings = { volume: 0.3, isMuted: true, shuffle: true, repeat: 'one' } as const;
        savePlayerSettings(settings);
        expect(loadPlayerSettings()).toEqual(settings);
    });

    it('returns nothing when storage is empty or malformed', () => {
        expect(loadPlayerSettings()).toEqual({});
        localStorage.setItem(STORAGE_PLAYER_SETTINGS_KEY, '{not json');
        expect(loadPlayerSettings()).toEqual({});
    });

    it('drops invalid values and keeps valid ones', () => {
        localStorage.setItem(
            STORAGE_PLAYER_SETTINGS_KEY,
            JSON.stringify({ volume: 4, isMuted: 'yes', shuffle: true, repeat: 'twice' }),
        );
        expect(loadPlayerSettings()).toEqual({ shuffle: true });
    });
});
