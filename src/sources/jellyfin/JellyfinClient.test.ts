import { describe, expect, it } from 'vitest';
import { buildJellyfinAuthHeader, JellyfinClient, normalizeServerUrl } from './JellyfinClient';

describe('JellyfinClient', () => {
    it('normalizes server URLs cleanly', () => {
        expect(normalizeServerUrl('https://music.example.com///')).toBe(
            'https://music.example.com',
        );
        expect(normalizeServerUrl('http://localhost:8096/')).toBe('http://localhost:8096');
        expect(normalizeServerUrl('media.home.lan:8096')).toBe('https://media.home.lan:8096');
        expect(normalizeServerUrl('   ')).toBe('');
    });

    it('builds valid MediaBrowser authorization headers', () => {
        const unauthenticated = buildJellyfinAuthHeader('dev-123');
        expect(unauthenticated).toContain('Client="webTunes"');
        expect(unauthenticated).toContain('DeviceId="dev-123"');
        expect(unauthenticated).not.toContain('Token=');

        const authenticated = buildJellyfinAuthHeader('dev-123', 'tok-xyz');
        expect(authenticated).toContain('Token="tok-xyz"');
    });

    it('builds universal audio stream and artwork URLs', () => {
        const client = new JellyfinClient({
            serverUrl: 'http://localhost:8096/',
            deviceId: 'dev-1',
            userId: 'usr-9',
            accessToken: 'abc-token',
        });

        const streamUrl = client.buildStreamUrl('track-42');
        expect(streamUrl).toContain('http://localhost:8096/Audio/track-42/universal?');
        expect(streamUrl).toContain('UserId=usr-9');
        expect(streamUrl).toContain('ApiKey=abc-token');

        const headerOnlyUrl = client.buildStreamUrl('track-42', false);
        expect(headerOnlyUrl).not.toContain('ApiKey=');

        const imageUrl = client.buildImageUrl('album-7', 'tag-5', 256);
        expect(imageUrl).toBe(
            'http://localhost:8096/Items/album-7/Images/Primary?maxWidth=256&quality=90&tag=tag-5',
        );
    });
});
