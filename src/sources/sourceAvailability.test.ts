import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SourceConnectionConfig } from '@/types/source';
import {
    getSourceUnavailableReason,
    isOnlineSource,
    probeOnlineSource,
} from './sourceAvailability';

const demoSource: SourceConnectionConfig = {
    id: 'demo-library',
    type: 'demo',
    name: 'Demo Library',
};

const localSource: SourceConnectionConfig = {
    id: 'local-1',
    type: 'local',
    name: 'My Music',
};

const jellyfinSource: SourceConnectionConfig = {
    id: 'jellyfin-1',
    type: 'jellyfin',
    name: 'Home Jellyfin',
    serverUrl: 'https://music.example.com',
    deviceId: 'dev-1',
};

describe('sourceAvailability', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('identifies online vs offline-capable sources', () => {
        expect(isOnlineSource(demoSource)).toBe(false);
        expect(isOnlineSource(localSource)).toBe(false);
        expect(isOnlineSource(jellyfinSource)).toBe(true);
    });

    it('never marks demo or local sources unavailable even when offline', () => {
        expect(getSourceUnavailableReason(demoSource, false, {})).toBeNull();
        expect(getSourceUnavailableReason(localSource, false, {})).toBeNull();
    });

    it('marks online sources unavailable when offline', () => {
        expect(getSourceUnavailableReason(jellyfinSource, false, { 'jellyfin-1': true })).toBe(
            'Offline',
        );
    });

    it('marks online sources unavailable when unreachable while online', () => {
        expect(getSourceUnavailableReason(jellyfinSource, true, { 'jellyfin-1': false })).toBe(
            'Server unreachable',
        );
        expect(getSourceUnavailableReason(jellyfinSource, true, { 'jellyfin-1': true })).toBeNull();
        expect(getSourceUnavailableReason(jellyfinSource, true, {})).toBeNull();
    });

    it('probes Jellyfin public info and returns false on network failure', async () => {
        const fetchSpy = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ ServerName: 'Home' }), { status: 200 }),
            )
            .mockRejectedValueOnce(new TypeError('Failed to fetch'));

        await expect(probeOnlineSource(jellyfinSource)).resolves.toBe(true);
        await expect(probeOnlineSource(jellyfinSource)).resolves.toBe(false);
        expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
});
