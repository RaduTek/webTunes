import { describe, expect, it } from 'vitest';
import {
    changeSyncSource,
    createSyncSettings,
    resolveSyncSource,
    toggleSyncItem,
} from './syncSettings';

describe('sync settings', () => {
    const picked = toggleSyncItem(createSyncSettings('a'), 'artists', 'x');

    it('toggles an item in its own list only', () => {
        expect([...picked.music.selection.artists]).toEqual(['x']);
        expect(picked.music.selection.albums.size).toBe(0);
        expect(toggleSyncItem(picked, 'artists', 'x').music.selection.artists.size).toBe(0);
        expect(picked.music.selection.artists.size).toBe(1);
    });

    it('clears the picked items when the source changes', () => {
        const changed = changeSyncSource(picked, 'b');
        expect(changed.music.sourceId).toBe('b');
        expect(changed.music.selection.artists.size).toBe(0);
        expect(changeSyncSource(picked, 'a')).toBe(picked);
    });

    it('falls back to the first source when the chosen one is gone', () => {
        expect(resolveSyncSource(picked, ['b', 'a'])).toBe(picked);
        const resolved = resolveSyncSource(picked, ['b', 'c']);
        expect(resolved.music.sourceId).toBe('b');
        expect(resolved.music.selection.artists.size).toBe(0);
    });
});
